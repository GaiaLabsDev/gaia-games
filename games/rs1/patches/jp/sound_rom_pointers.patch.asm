;SoundRomPointersMap reads a value from $050000 up as the file offset plus $28000. The original compares its mid
;word with fixed bank limits ($0580, $0600, $0680, $0700) and so reaches only banks $05-$09. These bytes, written
;over the first two steps of that chain at the same size, work out the bank and address for any such value: the mid
;word M becomes M + ((M - $0500) AND $FF80) + $80. Every value of the original ROM gives the same result, so a free
;layout may place the audio files in any bank. The rest of the old chain (loc_0205D7 to loc_0205EB) is no longer reached.

?BANK 04

?INCLUDE 'audio_service'

!D_soundRomPointers             20

---------------------------------------

loc_0205BA#9 {
    SBC #$0500
    AND #$FF80
    CLC
    ADC #$0080
}

loc_0205CD#0 {
    CLC
    ADC $D_soundRomPointers+1, X
    BRA loc_0205EF
    NOP
    NOP
    NOP
    NOP
    NOP
}
