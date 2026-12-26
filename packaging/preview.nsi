Unicode true
!include "..\.build\preview-version.nsh"
!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "x64.nsh"
!define PRODUCT "SciPlot"
!define APPKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\SciPlotPreview"
!define WEBVIEW "Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"
Name "${PRODUCT}"
OutFile "..\dist\SciPlot-Desktop-Setup-x64.exe"
VIProductVersion "${VERSION}.2"
VIAddVersionKey "ProductName" "SciPlot"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "FileDescription" "SciPlot"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "SciPlot contributors"
InstallDir "$LOCALAPPDATA\Programs\${PRODUCT}"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 64
Icon "..\SciPlot.ico"
UninstallIcon "..\SciPlot.ico"
!define MUI_ICON "..\SciPlot.ico"
!define MUI_UNICON "..\SciPlot.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\bin\${PRODUCT}.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "SimpChinese"

Function .onInit
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\${PRODUCT}"
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "Windows x64 required." /SD IDOK
    Abort
  ${EndIf}
  System::Call "kernel32::GetUserDefaultUILanguage() i .r0"
  StrCmp $0 2052 0 +2
  StrCpy $LANGUAGE 2052
FunctionEnd

Function CheckRuntime
  SetRegView 32
  ReadRegStr $0 HKLM "${WEBVIEW}" "pv"
  StrCmp $0 "" fallback
  StrCmp $0 "0.0.0.0" fallback done
  fallback:
  ReadRegStr $0 HKCU "${WEBVIEW}" "pv"
  StrCmp $0 "0.0.0.0" 0 done
  StrCpy $0 ""
  done:
FunctionEnd

Section
  SetShellVarContext current
  IfFileExists "$INSTDIR\bin\.sciplot-preview" ok
  IfFileExists "$INSTDIR\bin\*.*" 0 ok
  MessageBox MB_ICONSTOP "This folder belongs to another program. / 目标文件夹已被其他程序占用。" /SD IDOK
  Abort
  ok:
  Call CheckRuntime
  StrCmp $0 "" 0 ready
  InitPluginsDir
  File /oname=$PLUGINSDIR\MicrosoftEdgeWebview2Setup.exe "..\.build\MicrosoftEdgeWebview2Setup.exe"
  retry:
  DetailPrint "Installing Microsoft Edge WebView2 Runtime / 正在安装系统网页组件"
  ExecWait '"$PLUGINSDIR\MicrosoftEdgeWebview2Setup.exe" /silent /install' $1
  Call CheckRuntime
  StrCmp $0 "" 0 ready
  MessageBox MB_RETRYCANCEL|MB_ICONSTOP "WebView2 installation failed. Connect to the internet and retry. / WebView2 安装失败，请联网后重试。" /SD IDCANCEL IDRETRY retry
  Abort
  ready:
  SetOutPath "$INSTDIR\bin"
  File /r "..\dist\preview\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\${PRODUCT}.lnk" "$INSTDIR\bin\${PRODUCT}.exe" "" "$INSTDIR\bin\${PRODUCT}.exe" 0
  CreateShortcut "$SMPROGRAMS\${PRODUCT}.lnk" "$INSTDIR\bin\${PRODUCT}.exe" "" "$INSTDIR\bin\${PRODUCT}.exe" 0
  WriteRegStr HKCU "${APPKEY}" "DisplayName" "${PRODUCT}"
  WriteRegStr HKCU "${APPKEY}" "DisplayIcon" "$INSTDIR\bin\${PRODUCT}.exe"
  WriteRegStr HKCU "${APPKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${APPKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  StrCmp $INSTDIR "$LOCALAPPDATA\Programs\${PRODUCT}" 0 fail
  IfFileExists "$INSTDIR\bin\.sciplot-preview" 0 fail
  Delete "$DESKTOP\${PRODUCT}.lnk"
  Delete "$SMPROGRAMS\${PRODUCT}.lnk"
  !include "..\.build\preview-files.nsh"
  RMDir "$INSTDIR\bin"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${APPKEY}"
  Goto end
  fail:
  Abort
  end:
SectionEnd
