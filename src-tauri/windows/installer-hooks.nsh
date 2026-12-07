; Register as a Markdown candidate. The user chooses the default in Windows.
; Do not use bundle.fileAssociations: its NSIS macro changes extension defaults.
!define MULEDITOR_MARKDOWN_PROGID "${BUNDLEID}.Markdown"
!define MULEDITOR_CAPABILITIES "Software\${BUNDLEID}\Capabilities"
!define MULEDITOR_OPEN_COMMAND '$\"$INSTDIR\${MAINBINARYNAME}.exe$\" $\"%1$\"'

!macro NSIS_HOOK_POSTINSTALL
  WriteRegStr HKCU "Software\Classes\${MULEDITOR_MARKDOWN_PROGID}" "" "Markdown"
  WriteRegStr HKCU "Software\Classes\${MULEDITOR_MARKDOWN_PROGID}\DefaultIcon" "" '$\"$INSTDIR\${MAINBINARYNAME}.exe$\",0'
  WriteRegStr HKCU "Software\Classes\${MULEDITOR_MARKDOWN_PROGID}\shell\open\command" "" "${MULEDITOR_OPEN_COMMAND}"
  WriteRegStr HKCU "Software\Classes\.md\OpenWithProgids" "${MULEDITOR_MARKDOWN_PROGID}" ""
  WriteRegStr HKCU "Software\Classes\.markdown\OpenWithProgids" "${MULEDITOR_MARKDOWN_PROGID}" ""

  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe" "FriendlyAppName" "${PRODUCTNAME}"
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".md" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".markdown" ""
  WriteRegStr HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\shell\open\command" "" "${MULEDITOR_OPEN_COMMAND}"

  WriteRegStr HKCU "${MULEDITOR_CAPABILITIES}" "ApplicationName" "${PRODUCTNAME}"
  WriteRegStr HKCU "${MULEDITOR_CAPABILITIES}" "ApplicationDescription" "Markdown editor"
  WriteRegStr HKCU "${MULEDITOR_CAPABILITIES}" "ApplicationIcon" '$\"$INSTDIR\${MAINBINARYNAME}.exe$\",0'
  WriteRegStr HKCU "${MULEDITOR_CAPABILITIES}\FileAssociations" ".md" "${MULEDITOR_MARKDOWN_PROGID}"
  WriteRegStr HKCU "${MULEDITOR_CAPABILITIES}\FileAssociations" ".markdown" "${MULEDITOR_MARKDOWN_PROGID}"
  WriteRegStr HKCU "Software\RegisteredApplications" "${PRODUCTNAME}" "${MULEDITOR_CAPABILITIES}"
  !insertmacro UPDATEFILEASSOC
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  Push $0
  ; A later install in another directory may now own these registrations.
  ReadRegStr $0 HKCU "Software\Classes\${MULEDITOR_MARKDOWN_PROGID}\shell\open\command" ""
  ${If} $0 == "${MULEDITOR_OPEN_COMMAND}"
    DeleteRegValue HKCU "Software\Classes\.md\OpenWithProgids" "${MULEDITOR_MARKDOWN_PROGID}"
    DeleteRegValue HKCU "Software\Classes\.markdown\OpenWithProgids" "${MULEDITOR_MARKDOWN_PROGID}"
    DeleteRegKey HKCU "Software\Classes\${MULEDITOR_MARKDOWN_PROGID}"
    DeleteRegValue HKCU "Software\RegisteredApplications" "${PRODUCTNAME}"
    DeleteRegKey HKCU "${MULEDITOR_CAPABILITIES}"
    DeleteRegKey /ifempty HKCU "Software\${BUNDLEID}"
  ${EndIf}
  ReadRegStr $0 HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe\shell\open\command" ""
  ${If} $0 == "${MULEDITOR_OPEN_COMMAND}"
    DeleteRegKey HKCU "Software\Classes\Applications\${MAINBINARYNAME}.exe"
  ${EndIf}
  Pop $0
  !insertmacro UPDATEFILEASSOC
!macroend
