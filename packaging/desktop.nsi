Unicode true
!include "..\.build\version.nsh"
!include "MUI2.nsh"
!include "LogicLib.nsh"
Name "SciPlot Desktop"
OutFile "..\dist\SciPlot-Desktop-Setup-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\SciPlot Desktop"
RequestExecutionLevel user
SetCompressor /SOLID zlib
Icon "..\SciPlot.ico"
UninstallIcon "..\SciPlot.ico"
!define MUI_ICON "..\SciPlot.ico"
!define MUI_UNICON "..\SciPlot.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\bin\SciPlot Desktop.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "SimpChinese"
!define APPKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\SciPlotDesktop"
Function .onInit
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\SciPlot Desktop"
FunctionEnd
Section
  SetShellVarContext current
  IfFileExists "$INSTDIR\bin\.sciplot-build" ok
  IfFileExists "$INSTDIR\bin\*.*" 0 ok
  MessageBox MB_ICONSTOP "This folder belongs to another program." /SD IDOK
  Abort
  ok:
  SetOutPath "$INSTDIR\bin"
  File /r "..\dist\win-x64\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\SciPlot Desktop.lnk" "$INSTDIR\bin\SciPlot Desktop.exe" "" "$INSTDIR\bin\SciPlot Desktop.exe" 0
  CreateShortcut "$SMPROGRAMS\SciPlot Desktop.lnk" "$INSTDIR\bin\SciPlot Desktop.exe" "" "$INSTDIR\bin\SciPlot Desktop.exe" 0
  WriteRegStr HKCU "${APPKEY}" "DisplayName" "SciPlot Desktop"
  WriteRegStr HKCU "${APPKEY}" "DisplayIcon" "$INSTDIR\bin\SciPlot Desktop.exe"
  WriteRegStr HKCU "${APPKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${APPKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
  SetShellVarContext current
  StrCmp $INSTDIR "$LOCALAPPDATA\Programs\SciPlot Desktop" 0 fail
  IfFileExists "$INSTDIR\bin\.sciplot-build" 0 fail
  Delete "$DESKTOP\SciPlot Desktop.lnk"
  Delete "$SMPROGRAMS\SciPlot Desktop.lnk"
  !include "..\.build\files.nsh"
  RMDir "$INSTDIR\bin"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${APPKEY}"
  Goto end
  fail:
  Abort
  end:
SectionEnd
