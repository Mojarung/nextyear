using System;
using System.IO;
using System.IO.Compression;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Diagnostics;
using System.Windows.Forms;
using System.Reflection;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using Microsoft.Win32;

[assembly: AssemblyTitle("NextYear Setup")]
[assembly: AssemblyCompany("Mojarung")]
[assembly: AssemblyVersion("0.4.0.0")]

sealed class Setup : Form {
    static readonly string root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","Mojarung","NextYear");
    static readonly string bin = Path.Combine(root,"bin");
    const string marker = ".nextyear-0.4.0";
    static string PriorVersion(){
        foreach(string v in new[]{"0.3.0","0.2.0"})
            if(File.Exists(Path.Combine(root,".nextyear-"+v)))return v;
        return null;
    }
    static readonly bool ru = System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName=="ru";
    static string T(string r,string e){return ru?r:e;}

    [DllImport("user32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
    static extern IntPtr SendMessageTimeout(IntPtr w,uint m,IntPtr p,string s,uint flags,uint timeout,out IntPtr result);
    static bool PathEntry(bool add){
        using(var key=Registry.CurrentUser.CreateSubKey("Environment")){
            string old=(string)key.GetValue("Path","",RegistryValueOptions.DoNotExpandEnvironmentNames);
            var paths=new List<string>(old.Split(';'));
            int idx=paths.FindIndex(s=>String.Equals(s,bin,StringComparison.OrdinalIgnoreCase));
            if(add==(idx>=0))return false;
            if(add) {
                if(old=="")paths.Clear();
                paths.Add(bin);
            }else paths.RemoveAt(idx);
            var kind=key.GetValue("Path")==null?RegistryValueKind.ExpandString:key.GetValueKind("Path");
            key.SetValue("Path",String.Join(";",paths.ToArray()),kind);
        }
        IntPtr res;
        SendMessageTimeout(new IntPtr(65535),26,IntPtr.Zero,"Environment",2,1000,out res);
        return true;
    }
    static ZipArchive Package(){
        return new ZipArchive(Assembly.GetExecutingAssembly().GetManifestResourceStream("Payload"),ZipArchiveMode.Read);
    }
    static string Destination(string path, string name){
        var f=Path.GetFullPath(Path.Combine(path,name));
        if(!f.StartsWith(path+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))throw new IOException(name);
        return f;
    }
    static void CheckDir(string dir){
        if(Directory.Exists(dir)&&(File.GetAttributes(dir)&FileAttributes.ReparsePoint)!=0)throw new IOException(dir);
    }
    // A private staging directory is promoted only after every file is written.
    static void Extract(string target, string prior=null){
        if(!Environment.Is64BitOperatingSystem)throw new PlatformNotSupportedException("Windows x64");
        string path=Path.GetFullPath(target).TrimEnd('\\');
        bool upgrade=prior!=null;
        string backup=path+"-"+prior, state="Local";
        if(upgrade){
            CheckDir(path);
            string old=Path.Combine(path,".nextyear-"+prior);
            if(path!=root || (File.GetAttributes(old)&FileAttributes.ReparsePoint)!=0)throw new IOException(old);
            state=File.ReadAllText(old);
            if(state!="Local"&&state!="Path")throw new IOException(old);
            if(File.Exists(backup)||Directory.Exists(backup))throw new IOException(backup);
        }else if(Directory.Exists(path)||File.Exists(path))throw new IOException(T("Папка уже существует. Выбери новую папку. ","Choose a new folder. ")+path);
        string tmp=path+"-"+Guid.NewGuid().ToString("N")+".tmp";
        Directory.CreateDirectory(tmp);
        var made=new List<string>();
        try{
            using(var zip=Package()){
                foreach(var e in zip.Entries){
                    var dest=Destination(tmp,e.FullName);
                    Directory.CreateDirectory(Path.GetDirectoryName(dest));
                    using(var output=File.Open(dest,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
                        made.Add(dest);
                        using(var input=e.Open())input.CopyTo(output);
                        if(output.Length!=e.Length)throw new IOException(e.FullName);
                    }
                }
            }
            var flag=Path.Combine(tmp,marker);
            File.WriteAllText(flag,state);
            made.Add(flag);
            // Keep the entire old tree, including modified examples and user files.
            if(upgrade)Directory.Move(path,backup);
            try{Directory.Move(tmp,path);}
            catch{
                if(upgrade)Directory.Move(backup,path);
                throw;
            }
        } catch {
            foreach(var file in made)File.Delete(file);
            foreach(var dir in Directory.GetDirectories(tmp))if(Directory.GetFileSystemEntries(dir).Length==0)Directory.Delete(dir);
            if(Directory.GetFileSystemEntries(tmp).Length==0)Directory.Delete(tmp);
            throw;
        }
    }
    static byte[] Hash(Stream s){
        using(s)using(var h=System.Security.Cryptography.SHA256.Create())return h.ComputeHash(s);
    }
    // Only remove unmodified files from this exact version. Keep the user's programs.
    static void Remove(string path){
        CheckDir(path);
        string flag=Path.Combine(path,marker);
        string state=File.ReadAllText(flag);
        if(state!="Local"&&state!="Path")throw new IOException(flag);
        var dirs=new HashSet<string>();
        using(var zip=Package()){
            foreach(var e in zip.Entries){
                var f=Destination(path,e.FullName);
                var dir=Path.GetDirectoryName(f);
                CheckDir(dir);
                if(dir!=path)dirs.Add(dir);
                if(!File.Exists(f))continue;
                if((File.GetAttributes(f)&FileAttributes.ReparsePoint)!=0)continue;
                if(new FileInfo(f).Length==e.Length &&
                    Convert.ToBase64String(Hash(File.OpenRead(f)))==Convert.ToBase64String(Hash(e.Open())))File.Delete(f);
            }
        }
        if(state=="Path"&&path==root)PathEntry(false);
        File.Delete(flag);
        foreach(var dir in dirs)if(Directory.Exists(dir)&&Directory.GetFileSystemEntries(dir).Length==0)Directory.Delete(dir);
        if(Directory.GetFileSystemEntries(path).Length==0)Directory.Delete(path);
    }

    readonly Button go=new Button(),alt=new Button();
    readonly CheckBox pathBox=new CheckBox();
    readonly Label caption=new Label(),body=new Label();
    readonly Timer timer=new Timer();
    readonly Stopwatch clock=new Stopwatch();
    readonly Color amber=Color.FromArgb(255,199,102),milk=Color.FromArgb(255,242,212);
    string prior;
    bool installed,upgrade,waiting,busy;
    double amount;
    Setup(){
        Text="NextYear   /   Mojarung";
        StartPosition=FormStartPosition.CenterScreen;
        AutoScaleMode=AutoScaleMode.None;
        FormBorderStyle=FormBorderStyle.FixedSingle;
        MaximizeBox=false;
        ClientSize=new Size(650,454);
        DoubleBuffered=true;
        BackColor=Color.FromArgb(17,24,52);
        ForeColor=milk;
        Font=new Font("Segoe UI",10.5f);
        foreach(var b in new[]{go,alt}){
            b.FlatStyle=FlatStyle.Flat;b.FlatAppearance.BorderSize=0;
            b.Cursor=Cursors.Hand;b.Font=new Font(Font,FontStyle.Bold);
        }
        go.SetBounds(336,369,268,49);
        alt.SetBounds(44,369,276,49);
        go.BackColor=amber;go.ForeColor=BackColor;
        alt.BackColor=Color.FromArgb(38,51,89);
        caption.SetBounds(42,160,579,39);
        caption.Font=new Font("Segoe UI",16f,FontStyle.Bold);
        body.SetBounds(44,209,563,67);body.ForeColor=Color.FromArgb(206,216,239);
        pathBox.SetBounds(46,275,565,32);
        pathBox.Text=T("Добавить команду nextyear в PATH текущего пользователя","Add nextyear to the current user's PATH");
        pathBox.Checked=true;
        Controls.AddRange(new Control[]{caption,body,pathBox,go,alt});
        timer.Interval=60;
        timer.Tick+=delegate{Tick();};
        go.Click+=delegate{
            if(installed){Open("NextYear.html");return;}
            if(waiting){Commit();return;}
            waiting=true;pathBox.Visible=false;
            alt.Text=T("Отменить","Cancel");
            go.Text=T("Пропустить ожидание","Skip waiting");
            clock.Restart();Tick();timer.Start();
        };
        alt.Click+=delegate{
            if(!installed){Close();return;}
            if(MessageBox.Show(T("Удалить NextYear? Изменённые и новые файлы останутся.","Remove NextYear? New and modified files will stay."),Text,MessageBoxButtons.YesNo,MessageBoxIcon.Question)!=DialogResult.Yes)return;
            Work(delegate{Remove(root);});
        };
        FormClosing+=delegate(object sender, FormClosingEventArgs e){e.Cancel=busy;};
        RefreshState();
    }
    void Open(string file){
        try{Process.Start(new ProcessStartInfo(Path.Combine(root,file)){UseShellExecute=true});}
        catch(Exception e){MessageBox.Show(e.Message,Text);}
    }
    void RefreshState(){
        installed=File.Exists(Path.Combine(root,marker));
        amount=installed?1:0;waiting=false;
        caption.Text=installed?T("Успели. Можно писать код.","Done. Time to write code."):T("Установка без спешки","Take your time.");
        body.Text=installed?T("Примеры в папке examples. Для команды nextyear открой новый терминал.\n","Find samples in examples. For nextyear on PATH, open a new terminal.\n")+root:T("Редактор, примеры и интерпретатор. Windows x64, без интернета.\n","Editor, examples and interpreter. Windows x64, offline.\n")+root;
        prior=installed?null:PriorVersion();
        upgrade=prior!=null;
        pathBox.Visible=!installed&&!upgrade;
        go.Text=installed?T("Открыть редактор","Open editor"):T("Установить","Install");
        alt.Text=installed?T("Удалить NextYear","Uninstall NextYear"):T("Закрыть","Close");
        if(upgrade){
            caption.Text=T("Обновить NextYear до 0.4.0?","Update NextYear to 0.4.0?");
            body.Text=T("Настройки PATH сохранятся. Папку со старой версией и твоими программами переименуем в NextYear-"+prior+".","We'll keep your PATH settings and rename the folder with the old version and your programs to NextYear-"+prior+".");
            go.Text=T("Обновить","Update");
        }
        bool blocked=(!installed&&!upgrade&&(Directory.Exists(root)||File.Exists(root))) ||
                     (upgrade&&(Directory.Exists(root+"-"+prior)||File.Exists(root+"-"+prior)));
        go.Enabled=!blocked;
        if(blocked){
            pathBox.Visible=false;
            caption.Text=T("Папка уже занята","Folder already in use");
            body.Text=T("Перемести эту папку и снова запусти установщик.\n","Move this folder and run setup again.\n")+root+(upgrade?"-"+prior:"");
        }
        Invalidate();
    }
    async void Work(Action op){
        busy=true;go.Enabled=alt.Enabled=false;
        try{await System.Threading.Tasks.Task.Run(op);}
        catch(Exception e){MessageBox.Show(e.Message,Text,MessageBoxButtons.OK,MessageBoxIcon.Warning);}
        busy=false;go.Enabled=alt.Enabled=true;
        RefreshState();
    }
    void Commit(){
        timer.Stop();
        caption.Text=T("Распаковываем NextYear…","Extracting NextYear…");
        body.Text=root;
        bool updatePath=!upgrade && pathBox.Checked;
        Work(delegate{
            Extract(root,prior);
            if(updatePath && PathEntry(true))File.WriteAllText(Path.Combine(root,marker),"Path");
        });
    }
    void Tick(){
        double t=clock.Elapsed.TotalSeconds/42.0;
        if(t>=1){Commit();return;}
        amount=Math.Min(.99,1-Math.Pow(1-t,2.7));
        caption.Text=t<.21?T("Собираемся с мыслями…","Gathering our thoughts…"):
            t<.49?T("Откладываем дела на завтра…","Putting things off until tomorrow…"):
            t<.78?T("Убираем лишнюю скорость…","Removing excess speed…"):
            T("Остался один процент. Он в пути.","One percent left. It's on its way.");
        body.Text=T("Шуточная пауза перед установкой. Можно пропустить.","A ceremonial delay before setup. Skip it at any time.");
        Invalidate();
    }
    protected override void OnPaint(PaintEventArgs e){
        base.OnPaint(e);
        var g=e.Graphics;g.SmoothingMode=SmoothingMode.AntiAlias;
        using(var a=new SolidBrush(amber))using(var b=new SolidBrush(milk))
        using(var title=new Font("Segoe UI",34,FontStyle.Bold))
        using(var detail=new Font("Consolas",11,FontStyle.Bold))
        using(var pen=new Pen(milk,4)){
            var rnd=new Random(31);
            for(int i=0;i<60;i++){
                int x=rnd.Next(287,632),y=rnd.Next(19,128);
                float r=(float)(.86+rnd.NextDouble()*1.7);
                if(x>366 && (x<450||y<62||y>95))g.FillEllipse(i%4==0?a:b,x,y,r,r);
            }
            g.DrawString("NextYear",title,b,114,42);
            g.DrawString("0.4.0   /   MOJARUNG",detail,a,121,105);
            g.TranslateTransform(76,82);
            if(waiting)g.RotateTransform((float)(180*Math.Pow((clock.Elapsed.TotalSeconds%4)/4,7)));
            g.DrawLines(pen,new[]{new Point(-22,-29),new Point(22,-29),new Point(19,-17),new Point(-19,17),new Point(-22,29),new Point(22,29),new Point(19,17),new Point(-19,-17),new Point(-22,-29)});
            g.FillPolygon(a,new[]{new Point(-14,-22),new Point(14,-22),new Point(0,-7)});
            g.FillPolygon(a,new[]{new Point(-14,22),new Point(14,22),new Point(0,12)});
            g.ResetTransform();
            if(waiting){
                g.FillRectangle(Brushes.SlateGray,47,308,490,7);
                g.FillRectangle(a,47,308,(float)(490*amount),7);
                g.DrawString((int)(amount*100)+"%",detail,a,552,299);
            }
        }
    }
    [STAThread] static int Main(string[] args){
        try{
            if(args.Length==2&&args[0]=="--portable"){Extract(args[1]);return 0;}
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            using(var ui=new Setup()){
                if(args.Length==2 && args[0]=="--preview"){
                    using(var image=new Bitmap(ui.ClientSize.Width,ui.ClientSize.Height)){
                        ui.FormBorderStyle=FormBorderStyle.None;
                        ui.ShowInTaskbar=false;
                        ui.Opacity=0;
                        ui.Show();
                        Application.DoEvents();
                        ui.DrawToBitmap(image,new Rectangle(0,0,image.Width,image.Height));
                        image.Save(args[1],System.Drawing.Imaging.ImageFormat.Png);
                    }
                    return 0;
                }
                if(args.Length>0)return 2;
                Application.Run(ui);
            }
            return 0;
        }catch(Exception e){if(args.Length==0)MessageBox.Show(e.Message,"NextYear");return 1;}
    }
}
