; ZoneLink 1.0 installer. Build via tools/Build-ZoneLinkInstaller.ps1.
#ifndef PayloadDir
  #error PayloadDir must point to the clean staging directory
#endif
#ifndef ReleaseOutput
  #error ReleaseOutput must be supplied by the builder
#endif
[Setup]
AppId=ZoneLink.AntimatterMX
AppName=ZONE//LINK
AppVersion=1.0.0
AppPublisher=AntimatterMX - Orangutans Engineering Division
DefaultDirName={localappdata}\ZoneLink
DefaultGroupName=ZoneLink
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
OutputBaseFilename=ZoneLink-Setup-1.0.0-x64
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
Name: "{autoprograms}\ZoneLink"; Filename: "{app}\ZoneLink.exe"; WorkingDir: "{app}"
Name: "{autodesktop}\ZoneLink"; Filename: "{app}\ZoneLink.exe"; WorkingDir: "{app}"
[Run]
Filename: "{app}\ZoneLink.exe"; Description: "Start ZoneLink / Abrir ZoneLink"; Flags: nowait postinstall skipifsilent; Check: IntegrationOK
[UninstallDelete]
; Only application-generated files. The external MO2 addon is intentionally left intact.
Type: filesandordirs; Name: "{app}\data\maps"
Type: files; Name: "{app}\config\settings.json"
Type: files; Name: "{app}\config\install-receipt.json"
Type: files; Name: "{app}\logs\install.log"
[Code]
var
  PathsPage, ProfilePage: TInputDirWizardPage;
  OptionsPage: TInputOptionWizardPage;
  Good: Boolean;
  LastMO2: String;

function T(EN, ES: String): String;
begin
  if ActiveLanguage = 'spanish' then Result := ES else Result := EN;
end;

procedure InitializeWizard;
begin
  Good := False;
  PathsPage := CreateInputDirPage(wpSelectDir,
    T('Locate GAMMA','Localizar GAMMA'), T('Select the existing installation','Selecciona la instalacion existente'),
    T('Close GAMMA, MO2 and all ZoneLink processes. No game files will be replaced.',
      'Cierra GAMMA, MO2 y todos los procesos de ZoneLink. No se reemplazaran archivos del juego.'), False, '');
  PathsPage.Add('Anomaly (appdata, db, bin, tools):');
  PathsPage.Add('Mod Organizer 2 (ModOrganizer.exe, mods, profiles):');
  ProfilePage := CreateInputDirPage(PathsPage.ID, T('MO2 profile','Perfil de MO2'),
    T('Select the profile to enable ZoneLink in','Selecciona el perfil donde se activara ZoneLink'),
    T('Choose a folder inside the profiles directory. Other profiles remain unchanged.',
      'Elige una carpeta dentro de profiles. Los demas perfiles no se modificaran.'), False, '');
  ProfilePage.Add(T('Profile folder:','Carpeta del perfil:'));
  OptionsPage := CreateInputOptionPage(ProfilePage.ID,T('Compatibility and control','Compatibilidad y control'),
    T('Confirm your setup','Confirma tu configuracion'),
    T('Configure LAN access in the launcher after setup. Optional audiovisual effects can be disabled in the terminal.','Configura el acceso LAN en el launcher. Los efectos audiovisuales opcionales se pueden desactivar en el terminal.'), False, False);
  OptionsPage.Add(T('I have GAMMA 0.9.5 with neXt-Ray installed (required).','Tengo GAMMA 0.9.5 con neXt-Ray instalado (obligatorio).'));
  OptionsPage.Add(T('Enable bidirectional commands.','Habilitar comandos bidireccionales.'));
  OptionsPage.Values[0] := False;
  OptionsPage.Values[1] := True;
end;

function HasSupportedAVX(GameRoot: String): Boolean;
begin
  Result := FileExists(GameRoot+'\bin\AnomalyDX11AVX.exe') or
            FileExists(GameRoot+'\bin\AnomalyDX12AVX.exe');
end;

function NextButtonClick(CurPageID: Integer): Boolean;
var M, G, P, Sel: String;
begin
  Result := False;
  if CurPageID = PathsPage.ID then begin
    G := RemoveBackslash(PathsPage.Values[0]);
    M := RemoveBackslash(PathsPage.Values[1]);
    if (not DirExists(G+'\appdata')) or (not DirExists(G+'\db')) or
       (not FileExists(G+'\tools\converter.exe')) then begin
      MsgBox(T('Select the Anomaly folder containing appdata, db and tools\converter.exe.',
        'Selecciona la carpeta de Anomaly que contiene appdata, db y tools\converter.exe.'), mbError, MB_OK); Exit;
    end;
    if not HasSupportedAVX(G) then begin
      MsgBox(T('Anomaly\bin must contain AnomalyDX11AVX.exe or AnomalyDX12AVX.exe. Either one is enough.',
        'En Anomaly\bin debe estar AnomalyDX11AVX.exe o AnomalyDX12AVX.exe. Basta con uno de los dos.'), mbError, MB_OK); Exit;
    end;
    if (not FileExists(M+'\ModOrganizer.exe')) or (not DirExists(M+'\mods')) or
       (not DirExists(M+'\profiles')) then begin
      MsgBox(T('Select the portable MO2 folder containing ModOrganizer.exe, mods and profiles.',
        'Selecciona la carpeta de MO2 portable que contiene ModOrganizer.exe, mods y profiles.'), mbError, MB_OK); Exit;
    end;
    if LastMO2 <> M then begin
      Sel := GetIniString('General','selected_profile','',M+'\ModOrganizer.ini');
      if (Pos('@ByteArray(',Sel)=1) and (Length(Sel)>11) then Sel := Copy(Sel,12,Length(Sel)-12);
      if (Sel<>'') and FileExists(M+'\profiles\'+Sel+'\modlist.txt') then ProfilePage.Values[0] := M+'\profiles\'+Sel
      else ProfilePage.Values[0] := M+'\profiles';
      LastMO2 := M;
    end;
  end;
  if CurPageID = ProfilePage.ID then begin
    M := RemoveBackslash(PathsPage.Values[1]);
    P := RemoveBackslash(ProfilePage.Values[0]);
    if (CompareText(ExtractFileDir(P), M+'\profiles')<>0) or not FileExists(P+'\modlist.txt') then begin
      MsgBox(T('Select an existing profile folder inside MO2 profiles.','Selecciona un perfil existente dentro de profiles.'),mbError,MB_OK); Exit;
    end;
  end;
  if (CurPageID = OptionsPage.ID) and not OptionsPage.Values[0] then begin
    MsgBox(T('neXt-Ray is required for this release.','neXt-Ray es obligatorio para esta version.'),mbError,MB_OK); Exit;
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

function PrepareToInstall(var NeedsRestart: Boolean): String;
var A,M: String;
begin
  Result := '';
  A := ExpandConstant('{app}'); M := RemoveBackslash(PathsPage.Values[1]);
  if not OptionsPage.Values[0] then begin
    Result := T('Confirm GAMMA and neXt-Ray on the compatibility page.','Confirma GAMMA y neXt-Ray en la pagina de compatibilidad.'); Exit;
  end;
  if not EmptyOrMissing(A) then
    Result := T('Choose a fresh application directory. This release requires a fresh installation.',
      'Elige un directorio nuevo. Esta version requiere una instalacion nueva.');
  if DirExists(M+'\mods\ZoneLink - AntimatterMX') then
    Result := T('An existing ZoneLink addon was found. Back it up outside mods before continuing.',
      'Ya existe el addon ZoneLink. Respalda su carpeta fuera de mods antes de continuar.');
end;

function IntegrationOK: Boolean;
begin
  Result := Good;
end;

procedure CurStepChanged(CurStep: TSetupStep);
var A, Args, P: String; Code: Integer;
begin
  if CurStep=ssPostInstall then begin
    A := ExpandConstant('{app}');
    P := ExtractFileName(RemoveBackslash(ProfilePage.Values[0]));
    Args := '-X utf8 '+AddQuotes(A+'\tools\installer\install_assets.py')+
      ' --app '+AddQuotes(A)+' --game '+AddQuotes(RemoveBackslash(PathsPage.Values[0]))+
      ' --mo2 '+AddQuotes(RemoveBackslash(PathsPage.Values[1]))+' --profile '+AddQuotes(P);
    if OptionsPage.Values[1] then Args := Args+' --commands';
    WizardForm.StatusLabel.Caption := T('Extracting local game resources. This can take several minutes.',
      'Extrayendo recursos locales del juego. Puede tardar varios minutos.');
    WizardForm.ProgressGauge.Style := npbstMarquee;
    try
      Code := -1;
      if Exec(A+'\runtime\python\python.exe', Args, A, SW_HIDE, ewWaitUntilTerminated, Code) then Good := Code=0;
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
  Result := MsgBox(T('Close ZoneLink and GAMMA first. The MO2 addon and profile backup are NOT removed automatically in this release. Disable and remove the addon in MO2 if desired. Continue?',
    'Cierra ZoneLink y GAMMA. Esta version NO elimina automaticamente el addon ni el respaldo del perfil de MO2. Desactiva y elimina el addon en MO2 si lo deseas. Continuar?'),mbConfirmation,MB_YESNO)=IDYES;
end;
