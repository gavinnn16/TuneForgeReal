package main

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

const version = "0.2.3"

type install struct { Root, Apps string; Running bool }
type manifestEntry struct { Path string `json:"path"`; SHA256 string `json:"sha256"`; Bytes int64 `json:"bytes"` }
type backupRecord struct { ID string `json:"id"`; CreatedAt time.Time `json:"createdAt"`; SpotifyPath string `json:"spotifyPath"`; FileCount int `json:"fileCount"`; TotalBytes int64 `json:"totalBytes"` }

func main() {
	if err := run(os.Args[1:]); err != nil { fmt.Fprintln(os.Stderr, "TuneForge:", err); os.Exit(1) }
}
func run(args []string) error {
	if len(args)==0 || args[0]=="help" || args[0]=="--help" { help(); return nil }
	if args[0]=="version" || args[0]=="--version" { fmt.Println("TuneForge",version); return nil }
	data, err := os.UserConfigDir(); if err != nil { return err }; data=filepath.Join(data,"TuneForge")
	for _,d:=range []string{"Backups","Themes","Logs"} { if err:=os.MkdirAll(filepath.Join(data,d),0700); err!=nil{return err} }
	cfg:=filepath.Join(data,"config-xpui.ini")
	if _,err:=os.Stat(cfg);os.IsNotExist(err){ if err:=os.WriteFile(cfg,[]byte("[Setting]\ncurrent_theme = \ncolor_scheme = \ninject_css = 1\noverwrite_assets = 0\n"),0600);err!=nil{return err} }
	switch args[0] {
	case "status","detect","doctor":
		installs:=detect()
		fmt.Printf("TuneForge %s\nData: %s\nSpotify installs: %d\n",version,data,len(installs))
		for i,x:=range installs { fmt.Printf("%d. %s (running=%t)\n   %s\n",i+1,x.Root,x.Running,x.Apps) }
		if len(installs)==0 { fmt.Println("Spotify Apps folder not found in common install locations.") }
		fmt.Println("Spotify patching is not implemented in this build; no Spotify files were changed.")
		return nil
	case "config":
		if len(args)>1 && args[1]=="path" { fmt.Println(cfg);return nil }; return fmt.Errorf("usage: tuneforge config path")
	case "themes":
		if len(args)>1 && args[1]=="list" { entries,_:=os.ReadDir(filepath.Join(data,"Themes")); for _,e:=range entries { if e.IsDir(){fmt.Println(e.Name())} }; return nil }; return fmt.Errorf("usage: tuneforge themes list")
	case "theme":
		if len(args)<2 { return fmt.Errorf("usage: tuneforge theme create NAME | import FOLDER") }
		switch args[1] {
		case "create":
			if len(args)<3 { return fmt.Errorf("usage: tuneforge theme create NAME") }
			name:=strings.TrimSpace(strings.Join(args[2:]," ")); if name=="" || filepath.Base(name)!=name || strings.ContainsAny(name,"/\\:") { return fmt.Errorf("invalid theme name") }
			dir:=filepath.Join(data,"Themes",name); if err:=os.Mkdir(dir,0700);err!=nil{return err}
			if err:=os.WriteFile(filepath.Join(dir,"color.ini"),[]byte("[Base]\nmain = 101216\nsidebar = 0B0D11\nbutton = 7C9CFF\n"),0600);err!=nil{return err}
			if err:=os.WriteFile(filepath.Join(dir,"user.css"),[]byte("/* Local TuneForge starter theme; not injected into Spotify yet. */\n"),0600);err!=nil{return err}
			fmt.Println("Created local theme:",dir);return nil
		case "import":
			if len(args)!=3 { return fmt.Errorf("usage: tuneforge theme import FOLDER") }
			return importTheme(data,args[2])
		default:
			return fmt.Errorf("usage: tuneforge theme create NAME | import FOLDER")
		}
	case "backup":
		if len(args)<2{return fmt.Errorf("usage: tuneforge backup create|list|verify|restore")}
		switch args[1] {
		case "list":
			entries,_:=os.ReadDir(filepath.Join(data,"Backups")); n:=0
			for _,e:=range entries { if !e.IsDir(){continue}; b,err:=os.ReadFile(filepath.Join(data,"Backups",e.Name(),"backup.json"));if err!=nil{continue};var r backupRecord;if json.Unmarshal(b,&r)==nil{fmt.Printf("%s  %d files  %d bytes\n",r.ID,r.FileCount,r.TotalBytes);n++} }
			if n==0{fmt.Println("No backups yet.")};return nil
		case "create":
			x,err:=selectInstall();if err!=nil{return err};if x.Running{return fmt.Errorf("close Spotify before backing up")}
			id:="backup-"+time.Now().UTC().Format("20060102-150405-000000000"); dest:=filepath.Join(data,"Backups",id);stage:=dest+".staging"
			entries,total,err:=copyHash(x.Apps,filepath.Join(stage,"Apps"));if err!=nil{os.RemoveAll(stage);return err}
			r:=backupRecord{ID:id,CreatedAt:time.Now().UTC(),SpotifyPath:x.Root,FileCount:len(entries),TotalBytes:total}
			mb,_:=json.MarshalIndent(entries,"","  ");rb,_:=json.MarshalIndent(r,"","  ")
			if err=os.WriteFile(filepath.Join(stage,"manifest.json"),mb,0600);err!=nil{os.RemoveAll(stage);return err}
			if err=os.WriteFile(filepath.Join(stage,"backup.json"),rb,0600);err!=nil{os.RemoveAll(stage);return err}
			if err=os.Rename(stage,dest);err!=nil{os.RemoveAll(stage);return err}
			fmt.Printf("Backup created: %s (%d files, %d bytes)\n",id,len(entries),total);return nil
		case "verify":
			if len(args)<3{return fmt.Errorf("usage: tuneforge backup verify ID")};return verify(data,args[2])
		case "restore":
			return fmt.Errorf("restore is disabled in this initial CLI build; use verification and retain your original Spotify files")
		default:return fmt.Errorf("unknown backup command")
		}
	case "apply": return fmt.Errorf("Spotify patching is not implemented; no client files were changed")
	case "update": return fmt.Errorf("self-update is not implemented yet; use a verified release package")
	default:return fmt.Errorf("unknown command %q; run tuneforge help",args[0])
	}
}
func help(){fmt.Printf("TuneForge %s — Windows command-line tool\n\nCommands:\n  tuneforge help\n  tuneforge version\n  tuneforge status\n  tuneforge detect\n  tuneforge doctor\n  tuneforge backup create\n  tuneforge backup list\n  tuneforge backup verify ID\n  tuneforge themes list\n  tuneforge theme create NAME\n  tuneforge theme import FOLDER\n  tuneforge config path\n\nSpotify patching, injection, restore and self-update are not enabled in this build.\n",version)}
func importTheme(data, source string) error {
	abs, err := filepath.Abs(source); if err != nil { return err }
	st, err := os.Lstat(abs); if err != nil { return err }
	if !st.IsDir() || st.Mode()&os.ModeSymlink != 0 { return fmt.Errorf("theme source must be a normal folder") }
	name := filepath.Base(abs)
	if name == "." || name == string(filepath.Separator) || strings.ContainsAny(name, "/\\:") { return fmt.Errorf("invalid theme folder name") }
	hasThemeFile := false
	err = filepath.WalkDir(abs, func(p string, d os.DirEntry, e error) error {
		if e != nil { return e }
		info, e := os.Lstat(p); if e != nil { return e }
		if info.Mode()&os.ModeSymlink != 0 { return fmt.Errorf("theme contains a symbolic link: %s", p) }
		if !info.IsDir() && (strings.EqualFold(d.Name(), "color.ini") || strings.EqualFold(d.Name(), "user.css") || strings.EqualFold(d.Name(), "theme.json")) { hasThemeFile = true }
		return nil
	})
	if err != nil { return err }
	if !hasThemeFile { return fmt.Errorf("folder does not contain color.ini, user.css, or theme.json") }
	dest := filepath.Join(data, "Themes", name)
	if _, err := os.Lstat(dest); err == nil { return fmt.Errorf("theme %q already exists; remove or rename it first", name) } else if !os.IsNotExist(err) { return err }
	stage := dest + ".importing"
	if err := os.MkdirAll(stage, 0700); err != nil { return err }
	_, _, err = copyHash(abs, stage)
	if err != nil { os.RemoveAll(stage); return err }
	if err = os.Rename(stage, dest); err != nil { os.RemoveAll(stage); return err }
	fmt.Printf("Imported theme %q into %s\\n", name, dest)
	fmt.Println("Stored locally only; this does not inject or apply it to Spotify.")
	return nil
}

func detect() []install {
	var roots []string
	if runtime.GOOS=="windows" { a:=os.Getenv("APPDATA");l:=os.Getenv("LOCALAPPDATA");pf:=os.Getenv("PROGRAMFILES");if pf==""{pf=`C:\Program Files`};roots=[]string{filepath.Join(a,"Spotify"),filepath.Join(l,"Programs","Spotify"),filepath.Join(pf,"Spotify")} } else if runtime.GOOS=="darwin" { roots=[]string{"/Applications/Spotify.app/Contents"} } else { h,_:=os.UserHomeDir();roots=[]string{filepath.Join(h,".local/share/spotify"),"/usr/share/spotify"} }
	running:=false;if runtime.GOOS=="windows"{b,e:=exec.Command("tasklist.exe","/FI","IMAGENAME eq Spotify.exe","/FO","CSV","/NH").Output();running=e==nil&&strings.Contains(strings.ToLower(string(b)),"spotify.exe")}else{running=exec.Command("pgrep","-x","Spotify").Run()==nil}
	var found []install
	for _,root:=range roots{apps:=filepath.Join(root,"Apps");st,e:=os.Lstat(apps);if e!=nil||!st.IsDir()||st.Mode()&os.ModeSymlink!=0{continue};abs,_:=filepath.Abs(root);found=append(found,install{abs,apps,running})}
	return found
}
func selectInstall()(install,error){xs:=detect();if len(xs)==0{return install{},fmt.Errorf("Spotify Apps folder not found in common locations")};if len(xs)>1{return install{},fmt.Errorf("multiple Spotify installs found; selection support will be added later")};return xs[0],nil}
func copyHash(src,dst string)([]manifestEntry,int64,error){
	var entries []manifestEntry;var total int64
	err:=filepath.WalkDir(src,func(p string,d os.DirEntry,e error)error{if e!=nil{return e};info,e:=os.Lstat(p);if e!=nil{return e};if info.Mode()&os.ModeSymlink!=0{return fmt.Errorf("refusing symbolic link: %s",p)};rel,e:=filepath.Rel(src,p);if e!=nil{return e};if rel=="."{return os.MkdirAll(dst,0700)};target:=filepath.Join(dst,rel);if info.IsDir(){return os.MkdirAll(target,0700)};if !info.Mode().IsRegular(){return fmt.Errorf("refusing non-regular file: %s",p)};if e=os.MkdirAll(filepath.Dir(target),0700);e!=nil{return e};in,e:=os.Open(p);if e!=nil{return e};out,e:=os.OpenFile(target,os.O_CREATE|os.O_EXCL|os.O_WRONLY,0600);if e!=nil{in.Close();return e};h:=sha256.New();n,ce:=io.Copy(io.MultiWriter(out,h),in);ie:=in.Close();oe:=out.Close();if ce!=nil{return ce};if ie!=nil{return ie};if oe!=nil{return oe};entries=append(entries,manifestEntry{filepath.ToSlash(rel),hex.EncodeToString(h.Sum(nil)),n});total+=n;return nil})
	return entries,total,err
}
func verify(data,id string)error{
	if id==""||filepath.Base(id)!=id||strings.ContainsAny(id,"/\\"){return fmt.Errorf("invalid backup ID")}
	root:=filepath.Join(data,"Backups",id);info,e:=os.Lstat(root);if e!=nil{return e};if !info.IsDir()||info.Mode()&os.ModeSymlink!=0{return fmt.Errorf("backup path is not a normal folder")}
	b,e:=os.ReadFile(filepath.Join(root,"backup.json"));if e!=nil{return e};var r backupRecord;if e=json.Unmarshal(b,&r);e!=nil||r.ID!=id{return fmt.Errorf("invalid backup metadata")}
	b,e=os.ReadFile(filepath.Join(root,"manifest.json"));if e!=nil{return e};var entries []manifestEntry;if e=json.Unmarshal(b,&entries);e!=nil{return e};var total int64
	for _,x:=range entries{rel:=filepath.Clean(filepath.FromSlash(x.Path));if filepath.IsAbs(rel)||rel=="."||rel==".."||strings.HasPrefix(rel,".."+string(filepath.Separator)){return fmt.Errorf("unsafe path in backup manifest")};p:=filepath.Join(root,"Apps",rel);st,e:=os.Lstat(p);if e!=nil{return e};if !st.Mode().IsRegular()||st.Mode()&os.ModeSymlink!=0||st.Size()!=x.Bytes{return fmt.Errorf("backup file mismatch: %s",x.Path)};f,e:=os.Open(p);if e!=nil{return e};h:=sha256.New();n,e:=io.Copy(h,f);f.Close();if e!=nil{return e};if hex.EncodeToString(h.Sum(nil))!=x.SHA256||n!=x.Bytes{return fmt.Errorf("SHA-256 mismatch: %s",x.Path)};total+=n}
	if len(entries)!=r.FileCount||total!=r.TotalBytes{return fmt.Errorf("backup totals mismatch")};fmt.Printf("Verified %s: %d files, %d bytes; all SHA-256 hashes match.\n",id,len(entries),total);return nil
}

// Native CLI build: standard library only; Spotify patching remains disabled until verified.
