; Dedicated standalone installer. Original GAMMA installer remains separate.
#ifndef PayloadDir
  #error PayloadDir must point to the clean staging directory
#endif
#ifndef ReleaseOutput
  #error ReleaseOutput must be supplied by the builder
#endif
[Setup]
AppId=ZoneLink.AntimatterMX.Anomaly
AppName=ZONE//LINK - Anomaly 1.5.3
AppVersion=1.0.0
AppPublisher=AntimatterMX - Orangutans Engineering Division
DefaultDirName={localappdata}\ZoneLink-Anomaly
DefaultGroupName=ZoneLink Anomaly
DisableProgramGroupPage=yes
DisableDirPage=no
UsePreviousAppDir=no
PrivilegesRequired=lowest
ArchitecturesAllowed=x64os
ArchitecturesInstallIn64BitMode=x64os
WizardStyle=modern
Compression=lzma2
SolidCompression=yes
OutputDir={#ReleaseOutput}
OutputBaseFilename=ZoneLink-Anomaly-Setup-1.0.0-x64
SetupIconFile={#PayloadDir}\ZoneLink.ico
UninstallDisplayIcon={app}\ZoneLink.exe
CloseApplications=no
RestartApplications=no
AllowCancelDuringInstall=no
SetupLogging=yes
[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"
[Files]
Source: "{#PayloadDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
[Icons]
Name: "{autoprograms}\ZoneLink Anomaly"; Filename: "{app}\ZoneLink.exe"; WorkingDir: "{app}"
Name: "{autodesktop}\ZoneLink Anomaly"; Filename: "{app}\ZoneLink.exe"; WorkingDir: "{app}"
[Run]
Filename: "{app}\ZoneLink.exe"; Description: "Start ZoneLink / Abrir ZoneLink"; Flags: nowait postinstall skipifsilent; Check: IntegrationOK
[UninstallDelete]
; Do not remove external scripts automatically; never delete user saves or journal.
Type: filesandordirs; Name: "{app}\data\maps"
Type: files; Name: "{app}\config\settings.json"
Type: files; Name: "{app}\config\install-receipt.json"
Type: files; Name: "{app}\logs\install.log"
[Code]
var
  PathsPage: TInputDirWizardPage;
  OptionsPage: TInputOptionWizardPage;
  Good: Boolean;

function T(EN, ES: String): String;
begin
  if ActiveLanguage = 'spanish' then Result := ES else Result := EN;
end;

procedure InitializeWizard;
begin
  Good := False;
  PathsPage := CreateInputDirPage(wpSelectDir,
    T('Locate Anomaly 1.5.3','Localizar Anomaly 1.5.3'),
    T('Select the standalone game directory','Selecciona la carpeta del juego independiente'),
    T('Close Anomaly and all ZoneLink processes. No existing scripts will be overwritten. MO2 and neXt-Ray are not required.',
      'Cierra Anomaly y todos los procesos de ZoneLink. No se sobrescribiran scripts existentes. No necesitas MO2 ni neXt-Ray.'), False, '');
  PathsPage.Add('Anomaly (appdata, db, bin, tools):');
  OptionsPage := CreateInputOptionPage(PathsPage.ID, T('Compatibility and control','Compatibilidad y control'),
    T('Confirm your setup','Confirma tu configuracion'),
    T('This edition was validated on Anomaly 1.5.3 DX11 AVX. Configure LAN access in the launcher.',
      'Esta edicion se valido en Anomaly 1.5.3 DX11 AVX. Configura el acceso LAN en el launcher.'), False, False);
  OptionsPage.Add(T('I have a standalone Anomaly 1.5.3 installation.',
    'Tengo una instalacion independiente de Anomaly 1.5.3.'));
  OptionsPage.Add(T('Enable bidirectional commands.','Habilitar comandos bidireccionales.'));
  OptionsPage.Values[0] := False;
  OptionsPage.Values[1] := True;
end;

function GameOK(G: String): Boolean;
begin
  Result := DirExists(G+'\appdata') and DirExists(G+'\db') and
    FileExists(G+'\tools\converter.exe') and FileExists(G+'\bin\AnomalyDX11AVX.exe');
end;

function NextButtonClick(CurPageID: Integer): Boolean;
begin
  Result := False;
  if (CurPageID=PathsPage.ID) and not GameOK(RemoveBackslash(PathsPage.Values[0])) then begin
    MsgBox(T('Invalid Anomaly installation. Check appdata, db, tools and the stock DX11-AVX executable.',
      'Instalacion de Anomaly invalida. Comprueba appdata, db, tools y el ejecutable DX11-AVX original.'),mbError,MB_OK); Exit;
  end;
  if (CurPageID=OptionsPage.ID) and not OptionsPage.Values[0] then begin
    MsgBox(T('Confirm Anomaly 1.5.3 standalone.','Confirma Anomaly 1.5.3 independiente.'),mbError,MB_OK); Exit;
  end;
  Result := True;
end;

function EmptyOrMissing(Dir: String): Boolean;
var F: TFindRec;
begin
  Result := not DirExists(Dir);
  if Result then Exit;
  Result := True;
  if FindFirst(AddBackslash(Dir)+'*', F) then begin
    try
      repeat
        if (F.Name<>'.') and (F.Name<>'..') then begin Result := False; Break; end;
      until not FindNext(F);
    finally FindClose(F); end;
  end;
end;

function InsideOrEqual(A, B: String): Boolean;
begin
  A := AddBackslash(RemoveBackslash(A));
  B := AddBackslash(RemoveBackslash(B));
  Result := CompareText(Copy(A,1,Length(B)),B)=0;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var A,G: String; F: TFindRec;
begin
  Result := '';
  A := ExpandConstant('{app}'); G := RemoveBackslash(PathsPage.Values[0]);
  if not OptionsPage.Values[0] or not GameOK(G) then begin
    Result := T('Confirm the standalone game directory and compatibility.',
      'Confirma la carpeta del juego independiente y la compatibilidad.'); Exit;
  end;
  if InsideOrEqual(A,G) or InsideOrEqual(G,A) then begin
    Result := T('Install ZoneLink in a separate directory outside Anomaly.',
      'Instala ZoneLink en una carpeta separada, fuera de Anomaly.'); Exit;
  end;
  if not EmptyOrMissing(A) then begin
    Result := T('Choose a fresh application directory.','Elige una carpeta de aplicacion nueva.'); Exit;
  end;
  if FindFirst(G+'\gamedata\scripts\zonelink_*.script', F) then begin
    FindClose(F);
    Result := T('Existing ZoneLink scripts found. Back up all zonelink_*.script files outside gamedata before continuing.',
      'Hay scripts ZoneLink existentes. Respalda todos los zonelink_*.script fuera de gamedata antes de continuar.');
  end;
end;

function IntegrationOK: Boolean;
begin
  Result := Good;
end;

procedure CurStepChanged(CurStep: TSetupStep);
var A, Args: String; Code: Integer;
begin
  if CurStep=ssPostInstall then begin
    A := ExpandConstant('{app}');
    Args := '-X utf8 '+AddQuotes(A+'\tools\installer\install_assets.py')+
      ' --app '+AddQuotes(A)+' --game '+AddQuotes(RemoveBackslash(PathsPage.Values[0]))+' --standalone';
    if OptionsPage.Values[1] then Args := Args+' --commands';
    WizardForm.StatusLabel.Caption := T('Extracting local game resources. This can take several minutes.',
      'Extrayendo recursos locales del juego. Puede tardar varios minutos.');
    WizardForm.ProgressGauge.Style := npbstMarquee;
    try
      Code := -1;
      if Exec(A+'\runtime\python\python.exe',Args,A,SW_HIDE,ewWaitUntilTerminated,Code) then Good := Code=0;
    finally
      WizardForm.ProgressGauge.Style := npbstNormal;
    end;
    if not Good then begin
      MsgBox(T('Integration failed. Check the installer log (if retained) at: ',
        'Fallo la integracion. Consulta el log si se conserva en: ')+A+'\logs\install.log',mbError,MB_OK);
      RaiseException('ZoneLink integration failed. Exit code: '+IntToStr(Code));
    end;
  end;
end;

function InitializeUninstall: Boolean;
begin
  Result := MsgBox(T('Close ZoneLink and Anomaly. This uninstaller does NOT remove the external ZoneLink scripts from gamedata. Remove only those scripts manually if desired. Continue?',
    'Cierra ZoneLink y Anomaly. No se eliminan automaticamente los scripts externos de ZoneLink en gamedata. Puedes eliminar solo esos scripts manualmente si lo deseas. Continuar?'),mbConfirmation,MB_YESNO)=IDYES;
end;
