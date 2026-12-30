param([string]$Runtime)
$ErrorActionPreference='Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
  $dist=Join-Path $PWD 'dist'
  New-Item -ItemType Directory -Force -Path $dist | Out-Null
  $v='v26.15.1'
  $zip="node-$v-win-x64.zip"
  $check='d2547f11d5f9b9d227c73ae32ce7c47ea9acfdf1fe77421268909c5e0c37de1e'
  if(!$Runtime){
    $Runtime=Join-Path $dist $zip
    if(!(Test-Path -LiteralPath $Runtime)){Invoke-WebRequest "https://nodejs.org/dist/$v/$zip" -OutFile $Runtime}
  }
  $Runtime=(Resolve-Path -LiteralPath $Runtime).Path
  if((Get-FileHash -LiteralPath $Runtime).Hash -ne $check){throw 'Node archive checksum mismatch'}
  node bundle.js
  if($LASTEXITCODE -ne 0){throw 'HTML build failed'}
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  Add-Type -AssemblyName System.IO.Compression
  $file=Join-Path $dist 'payload.zip'
  $stream=[IO.File]::Open($file,[IO.FileMode]::Create)
  $z=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
  $r=[IO.Compression.ZipFile]::OpenRead($Runtime)
  try {
    foreach ($item in @('engine.js','values.js','cli.js','progress.js','package.json','program.nextyear','LICENSE','dist/NextYear.html','installer/nextyear.cmd')+@(Get-ChildItem examples -File -Filter '*.nextyear'|ForEach-Object {'examples/'+$_.Name})){
      $name=$item.Replace('dist/','').Replace('installer/','bin/')
      $null=[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($z,(Resolve-Path $item).Path,$name)
    }
    foreach($n in 'node.exe','LICENSE'){
      $src=$r.GetEntry("node-$v-win-x64/$n").Open()
      $dst=$z.CreateEntry("runtime/$n").Open()
      try {$src.CopyTo($dst)} finally {$dst.Dispose();$src.Dispose()}
    }
  }finally{$z.Dispose();$stream.Dispose();$r.Dispose()}
  $csc=Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
  & $csc /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 /reference:System.IO.Compression.dll /reference:System.Windows.Forms.dll /reference:System.Drawing.dll '/resource:dist\payload.zip,Payload' '/out:dist\NextYear-Setup.exe' 'installer\Setup.cs'
  if($LASTEXITCODE -ne 0){throw 'Setup build failed'}
  Get-Item dist/NextYear-Setup.exe | Select-Object Name,Length
} finally { Pop-Location }
