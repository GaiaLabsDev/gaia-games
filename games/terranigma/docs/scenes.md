# Scene list (EU)

903 of 1104 scene ids have a map metadata entry; 266 carry a place-name banner. The list is generated from the EU ROM; do not edit it by hand.

- **Id**: the scene id (`$7E047E`), also the index into the map metadata table at 0x6959C and the sprite placement tables at 0x28000 and 0x38000.
- **Metadata**: the 24-bit pointer of the scene's map metadata entry.
- **Banner**: the name the game shows on entering, text of the form `$FF <text> $D4` in the scene's sprite placement data. This is the game's own text, so it wins over the spelling of a walkthrough. A few scenes share placement data and list several banners.
- **Warp**: what happened when the scene was entered directly. "no (→ $x)" means the game moved on to another scene by itself (a cutscene or redirect).

| Id | Dec | Metadata | Banner | Warp |
|---|---|---|---|---|
| $000 | 0 | $9A:8002 |  | no (→ $00F) |
| $001 | 1 | $9A:8169 |  | yes |
| $002 | 2 | $9A:81B3 |  | yes |
| $003 | 3 | $9A:81E3 |  | yes |
| $004 | 4 | $B5:8002 |  | yes |
| $005 | 5 | $9A:820D |  | yes |
| $006 | 6 | $9A:8249 |  | yes |
| $007 | 7 | $9A:827C |  | yes |
| $00A | 10 | $9A:8350 | Crysta | yes |
| $00B | 11 | $9A:8401 |  | yes |
| $00C | 12 | $9A:8446 |  | yes |
| $00D | 13 | $9A:844D | Elder's | yes |
| $00E | 14 | $9A:8454 |  | yes |
| $00F | 15 | $9A:8496 |  | yes |
| $010 | 16 | $9A:84AD |  | yes |
| $011 | 17 | $9A:84B4 |  | yes |
| $012 | 18 | $9A:84BB |  | yes |
| $013 | 19 | $9A:84D7 | Weaver's | yes |
| $014 | 20 | $9A:84DE |  | yes |
| $015 | 21 | $9A:84E5 |  | yes |
| $016 | 22 | $9A:84EC |  | yes |
| $017 | 23 | $9A:84F3 | Mill | yes |
| $018 | 24 | $9A:84FA |  | yes |
| $019 | 25 | $9A:8501 |  | yes |
| $01A | 26 | $9A:8508 |  | yes |
| $01B | 27 | $9A:8524 | Domicile | yes |
| $01C | 28 | $9A:852B |  | yes |
| $01D | 29 | $9A:8532 | Magishop | yes |
| $01E | 30 | $9A:856B | Merchant | no (→ $00A) |
| $01F | 31 | $9A:85C6 | Fortunes | no (→ $00A) |
| $020 | 32 | $9A:85E9 |  | yes |
| $021 | 33 | $9A:85F5 |  | yes |
| $022 | 34 | $9A:8283 |  | yes |
| $023 | 35 | $9A:828A |  | yes |
| $024 | 36 | $B5:8037 |  | yes |
| $025 | 37 | $9A:82B0 |  | yes |
| $026 | 38 | $9A:82E9 |  | yes |
| $03C | 60 | $9A:82F9 |  | yes |
| $03D | 61 | $9A:8300 |  | yes |
| $03E | 62 | $9A:8307 |  | yes |
| $03F | 63 | $9A:830E |  | yes |
| $040 | 64 | $9A:8315 |  | yes |
| $041 | 65 | $9A:831C | Center | yes |
| $042 | 66 | $9A:8338 | Weapons | yes |
| $043 | 67 | $9A:8340 | Armor | yes |
| $044 | 68 | $9A:8348 | Items | yes |
| $046 | 70 | $9A:8605 | Evegreen | yes |
| $047 | 71 | $9A:8646 | Evegreen | yes |
| $048 | 72 | $9A:8666 | Evegreen | yes |
| $049 | 73 | $9A:8672 |  | yes |
| $04C | 76 | $9A:867E | Sanctuar | yes |
| $04D | 77 | $9A:86C5 | Kingnest | yes |
| $04E | 78 | $9A:86DD | Sanctuar | yes |
| $050 | 80 | $B5:8070 | Windvale | yes |
| $051 | 81 | $B5:808A |  | yes |
| $052 | 82 | $EE:0845 | Lab | yes |
| $053 | 83 | $9A:86F4 | Safarium | yes |
| $054 | 84 | $9A:8722 | Lion Den | yes |
| $055 | 85 | $9A:8729 |  | yes |
| $056 | 86 | $9A:8735 |  | yes |
| $057 | 87 | $9A:8741 |  | yes |
| $05D | 93 | $9A:874D |  | yes |
| $05E | 94 | $9A:8754 |  | yes |
| $060 | 96 | $9A:875B |  | yes |
| $061 | 97 | $9A:8767 | Louran | yes |
| $062 | 98 | $9A:8773 |  | yes |
| $063 | 99 | $9A:877F | Front | yes |
| $064 | 100 | $9A:878B | Dining | yes |
| $065 | 101 | $9A:8797 |  | yes |
| $066 | 102 | $9A:87A3 |  | yes |
| $067 | 103 | $9A:87AF |  | yes |
| $068 | 104 | $9A:87BB | Temjin's | yes |
| $069 | 105 | $9A:87C7 |  | yes |
| $06A | 106 | $9A:87D3 |  | yes |
| $06B | 107 | $9A:87DF | Meilin's | yes |
| $06C | 108 | $9A:87EB |  | yes |
| $06D | 109 | $9A:87F7 | Meilin's | yes |
| $06E | 110 | $9A:8803 | Shop | yes |
| $06F | 111 | $9A:8813 | Storage | yes |
| $070 | 112 | $9A:881F |  | no (→ $061) |
| $071 | 113 | $9A:882B | Tollgate | yes |
| $072 | 114 | $9A:883C |  | yes |
| $073 | 115 | $9A:8843 | Molly's | yes |
| $074 | 116 | $9A:8854 |  | yes |
| $075 | 117 | $EE:084C | Crashpad | yes |
| $076 | 118 | $EE:0866 | Poultry | yes |
| $077 | 119 | $EE:0877 |  | yes |
| $078 | 120 | $9A:885B | Colo. R | yes |
| $079 | 121 | $9A:887A | Lhasa | yes |
| $07A | 122 | $9A:88C4 |  | yes |
| $07B | 123 | $9A:88D5 |  | yes |
| $07C | 124 | $9A:891E |  | yes |
| $07D | 125 | $9A:8925 |  | yes |
| $07E | 126 | $9A:892C |  | yes |
| $07F | 127 | $9A:893D |  | yes |
| $080 | 128 | $9A:894E |  | yes |
| $081 | 129 | $9A:895F |  | yes |
| $082 | 130 | $9A:8970 |  | yes |
| $083 | 131 | $9A:8981 |  | yes |
| $084 | 132 | $9A:8992 |  | yes |
| $085 | 133 | $9A:89A3 |  | yes |
| $086 | 134 | $9A:89BB |  | yes |
| $087 | 135 | $9A:89CC | Shop | yes |
| $088 | 136 | $9A:89E5 | Nomads' | yes |
| $089 | 137 | $9A:8A19 |  | yes |
| $08A | 138 | $9A:8A30 |  | yes |
| $08B | 139 | $9A:8A37 |  | yes |
| $08C | 140 | $9A:8A3E | Quatro's | yes |
| $08D | 141 | $9A:8A6E |  | yes |
| $08E | 142 | $9A:8AA2 |  | yes |
| $08F | 143 | $9A:8AA9 |  | yes |
| $090 | 144 | $9A:8AB0 | Caravan | yes |
| $091 | 145 | $9A:8AC3 |  | yes |
| $092 | 146 | $9A:8ADA |  | yes |
| $093 | 147 | $9A:8AE1 |  | yes |
| $094 | 148 | $9A:8AE8 |  | yes |
| $095 | 149 | $9A:8B19 | Penginea | yes |
| $096 | 150 | $9A:8B4F |  | yes |
| $097 | 151 | $9A:8B5B |  | yes |
| $098 | 152 | $9A:8B67 |  | yes |
| $099 | 153 | $9A:8B73 |  | yes |
| $09A | 154 | $9A:8B7F |  | yes |
| $09B | 155 | $9A:8B8B |  | yes |
| $09C | 156 | $9A:8B97 |  | yes |
| $09D | 157 | $9A:8BEA |  | yes |
| $09E | 158 | $9A:8BF1 |  | yes |
| $09F | 159 | $9A:8BF8 |  | yes |
| $0A0 | 160 | $9A:8BFF |  | yes |
| $0A1 | 161 | $9A:8C10 |  | yes |
| $0A2 | 162 | $9A:8C21 |  | yes |
| $0A3 | 163 | $9A:8C32 | Quarters | yes |
| $0A4 | 164 | $9A:8C4A | Dining | yes |
| $0A5 | 165 | $9A:8C62 | Library | yes |
| $0A6 | 166 | $9A:8C73 |  | yes |
| $0A7 | 167 | $9A:8C84 |  | yes |
| $0A8 | 168 | $9A:8C95 | Chamber | yes |
| $0A9 | 169 | $9A:8CA6 | Lounge | yes |
| $0AA | 170 | $9A:8CB7 | Lounge | yes |
| $0AB | 171 | $9A:8CC8 |  | yes |
| $0AC | 172 | $9A:8CD9 |  | yes |
| $0AD | 173 | $9A:8CEA | Jail | yes |
| $0AE | 174 | $9A:8D35 | Pantry | yes |
| $0AF | 175 | $9A:8D4D |  | yes |
| $0B0 | 176 | $9A:8D5E |  | yes |
| $0B1 | 177 | $9A:8D6F |  | yes |
| $0B2 | 178 | $9A:8D80 | Princess | no (→ $0B4) |
| $0B3 | 179 | $9A:8D91 | King | no (→ $0B4) |
| $0B4 | 180 | $9A:8DA2 |  | yes |
| $0B5 | 181 | $9A:8DB3 |  | yes |
| $0B6 | 182 | $9A:8DC4 |  | yes |
| $0B7 | 183 | $9A:8DD5 | Tower | yes |
| $0B8 | 184 | $9A:8DE8 |  | yes |
| $0B9 | 185 | $9A:8DFB |  | yes |
| $0BA | 186 | $9A:8E0E |  | yes |
| $0BB | 187 | $9A:8E21 | Tower | yes |
| $0BC | 188 | $9A:8E34 |  | yes |
| $0BD | 189 | $9A:8E47 |  | yes |
| $0BE | 190 | $DB:0002 | Loire | yes |
| $0BF | 191 | $DB:005E | Winery | yes |
| $0C0 | 192 | $DB:00D2 |  | yes |
| $0C1 | 193 | $DB:00D9 | Papilo's | yes |
| $0C2 | 194 | $DB:00E0 |  | yes |
| $0C3 | 195 | $DB:00E7 | Bounty's | yes |
| $0C4 | 196 | $DB:00EE |  | yes |
| $0C5 | 197 | $DB:00F5 |  | yes |
| $0C6 | 198 | $DB:00FC |  | yes |
| $0C7 | 199 | $DB:0103 | Merchant | yes |
| $0C8 | 200 | $DB:0116 |  | yes |
| $0C9 | 201 | $DB:0132 |  | yes |
| $0CA | 202 | $DB:0139 | Jean's | yes |
| $0CB | 203 | $DB:0140 |  | yes |
| $0CC | 204 | $DB:0147 | Matis's | yes |
| $0CD | 205 | $DB:0163 | Louis's | yes |
| $0CE | 206 | $DB:016A |  | yes |
| $0CF | 207 | $DB:0171 | Simone's | yes |
| $0D0 | 208 | $DB:0178 | Magishop | yes |
| $0D1 | 209 | $DB:018B | Fortunes | no (→ $0BE) |
| $0D3 | 211 | $DB:0192 | 1st Ave. | yes |
| $0D4 | 212 | $DB:01CB | 2nd Ave. | yes |
| $0D5 | 213 | $DB:01DC | Matis's | yes |
| $0D6 | 214 | $DB:0219 | Pierre's | yes |
| $0D7 | 215 | $DB:0227 | Merchant | yes |
| $0D8 | 216 | $DB:023E | Magishop | yes |
| $0D9 | 217 | $DB:0258 | Bounty's | yes |
| $0DA | 218 | $DB:0263 |  | yes |
| $0DB | 219 | $DB:026E |  | yes |
| $0DC | 220 | $DB:0279 |  | yes |
| $0DD | 221 | $DB:0284 |  | yes |
| $0DE | 222 | $DB:0292 |  | yes |
| $0DF | 223 | $DB:02A0 | Jean's | yes |
| $0E0 | 224 | $DB:02B9 |  | yes |
| $0E1 | 225 | $DB:02C4 |  | yes |
| $0E2 | 226 | $DB:02CF | Winery | yes |
| $0E3 | 227 | $DB:02DA |  | yes |
| $0E4 | 228 | $DB:02E5 | Papilo's | yes |
| $0E5 | 229 | $DB:02F3 |  | yes |
| $0E6 | 230 | $DB:0301 |  | yes |
| $0E7 | 231 | $DB:030F |  | yes |
| $0E8 | 232 | $DB:031D |  | yes |
| $0E9 | 233 | $DB:032B |  | yes |
| $0EA | 234 | $DB:0336 |  | yes |
| $0EB | 235 | $DB:0341 | Marily's | yes |
| $0EC | 236 | $DB:035A |  | yes |
| $0ED | 237 | $DB:0365 | Tourist | yes |
| $0EE | 238 | $DB:0373 | Police | yes |
| $0EF | 239 | $DB:037E | Jail | yes |
| $0F0 | 240 | $DB:0385 | Loire | yes |
| $0F1 | 241 | $DB:03BE |  | yes |
| $0F2 | 242 | $DB:03CF | Matis's | yes |
| $0F3 | 243 | $DB:0408 |  | yes |
| $0F4 | 244 | $DB:0416 | Pierre's | yes |
| $0F5 | 245 | $DB:0424 |  | yes |
| $0F6 | 246 | $DB:0432 | Merchant | yes |
| $0F7 | 247 | $DB:044C | Magishop | yes |
| $0F8 | 248 | $DB:0466 | Lobby | yes |
| $0F9 | 249 | $DB:0474 | Bar | yes |
| $0FA | 250 | $DB:0482 | Cafe | yes |
| $0FB | 251 | $DB:0490 |  | no (→ $0F8) |
| $0FC | 252 | $DB:049E |  | yes |
| $0FD | 253 | $9A:9179 |  | yes |
| $0FE | 254 | $B5:80B0 |  | yes |
| $0FF | 255 | $EE:06F1 |  | yes |
| $100 | 256 | $B5:8543 | Tower 1 | yes |
| $101 | 257 | $B5:8586 |  | yes |
| $102 | 258 | $B5:85CB |  | yes |
| $103 | 259 | $B5:85F4 |  | yes |
| $104 | 260 | $B5:861D |  | yes |
| $105 | 261 | $B5:8646 |  | yes |
| $106 | 262 | $B5:866F |  | yes |
| $107 | 263 | $B5:86B7 | Tower 2 | yes |
| $108 | 264 | $B5:86BE |  | yes |
| $109 | 265 | $B5:86D7 |  | yes |
| $10A | 266 | $B5:86E8 |  | yes |
| $10B | 267 | $B5:86F9 |  | yes |
| $10C | 268 | $B5:870A |  | yes |
| $10D | 269 | $B5:8937 |  | yes |
| $10E | 270 | $B5:871B | Tower 3 | yes |
| $10F | 271 | $B5:8722 |  | yes |
| $110 | 272 | $B5:875F |  | yes |
| $111 | 273 | $B5:8770 |  | yes |
| $112 | 274 | $B5:8781 |  | yes |
| $113 | 275 | $B5:8792 |  | yes |
| $114 | 276 | $B5:87A3 |  | yes |
| $115 | 277 | $B5:87AF | Tower 4 | yes |
| $116 | 278 | $B5:87B6 |  | yes |
| $117 | 279 | $B5:87F3 |  | yes |
| $118 | 280 | $B5:8804 |  | yes |
| $119 | 281 | $B5:8815 |  | yes |
| $11A | 282 | $B5:8826 |  | yes |
| $11B | 283 | $B5:8837 |  | yes |
| $11C | 284 | $B5:8870 | Tower 5 | yes |
| $11D | 285 | $B5:8880 |  | yes |
| $11E | 286 | $B5:88B8 |  | yes |
| $11F | 287 | $B5:88C4 |  | yes |
| $120 | 288 | $B5:88D0 |  | yes |
| $121 | 289 | $B5:88DC |  | yes |
| $122 | 290 | $B5:88ED |  | yes |
| $123 | 291 | $B5:88FE |  | yes |
| $125 | 293 | $B5:8990 | Astarica | yes |
| $127 | 295 | $B5:89BB | Hole | yes |
| $128 | 296 | $B5:89D3 | Portal | yes |
| $129 | 297 | $B5:89DA |  | yes |
| $12A | 298 | $B5:89E1 |  | yes |
| $12B | 299 | $B5:89E8 |  | yes |
| $12C | 300 | $B5:8A7D | Cavern | yes |
| $12D | 301 | $B5:8AB1 |  | yes |
| $12E | 302 | $B5:8ABD |  | yes |
| $12F | 303 | $B5:8AC9 |  | yes |
| $130 | 304 | $B5:8AD5 |  | yes |
| $131 | 305 | $B5:8AE1 |  | yes |
| $132 | 306 | $B5:8AED |  | yes |
| $133 | 307 | $B5:8AF9 |  | yes |
| $134 | 308 | $B5:8B05 |  | yes |
| $135 | 309 | $B5:8B11 |  | yes |
| $136 | 310 | $B5:8B1D |  | yes |
| $137 | 311 | $B5:8B29 |  | yes |
| $138 | 312 | $B5:8B35 |  | yes |
| $139 | 313 | $B5:8B41 |  | yes |
| $13A | 314 | $B5:8B4D |  | yes |
| $13B | 315 | $B5:8B8D |  | yes |
| $13C | 316 | $B5:8BCA |  | yes |
| $13D | 317 | $B5:8BD6 |  | yes |
| $13E | 318 | $B5:8BE2 |  | yes |
| $13F | 319 | $B5:8C12 |  | yes |
| $140 | 320 | $B5:8C4F |  | yes |
| $145 | 325 | $B5:8C9C |  | yes |
| $146 | 326 | $B5:8CC5 |  | yes |
| $147 | 327 | $B5:8CD1 | Grecliff | yes |
| $148 | 328 | $B5:8CDD |  | yes |
| $149 | 329 | $B5:8CE9 |  | yes |
| $14A | 330 | $B5:8CF5 |  | yes |
| $14B | 331 | $B5:8D01 |  | yes |
| $14C | 332 | $B5:8D0D |  | yes |
| $14D | 333 | $B5:8D19 |  | yes |
| $14E | 334 | $B5:8D25 |  | yes |
| $14F | 335 | $B5:8D55 |  | yes |
| $150 | 336 | $B5:8D61 |  | yes |
| $151 | 337 | $B5:8D6D |  | yes |
| $152 | 338 | $B5:8D86 |  | yes |
| $153 | 339 | $B5:8D9F |  | yes |
| $154 | 340 | $B5:8DAB |  | yes |
| $155 | 341 | $B5:8DB7 |  | yes |
| $156 | 342 | $B5:8DC3 |  | yes |
| $157 | 343 | $B5:8DCF |  | yes |
| $158 | 344 | $B5:8DDB |  | yes |
| $159 | 345 | $B5:8DE7 |  | yes |
| $15A | 346 | $B5:8DF3 |  | yes |
| $15B | 347 | $B5:8DFF |  | yes |
| $15E | 350 | $B5:8E0B | Zue | yes |
| $15F | 351 | $B5:8E6B |  | no (→ $15E) |
| $160 | 352 | $B5:8E72 |  | yes |
| $161 | 353 | $B5:8E79 |  | yes |
| $162 | 354 | $B5:8E9C |  | yes |
| $163 | 355 | $B5:8EA3 |  | yes |
| $164 | 356 | $B5:8EAA |  | yes |
| $165 | 357 | $B5:8EB1 |  | yes |
| $166 | 358 | $B5:8ED4 |  | yes |
| $167 | 359 | $B5:8EDB |  | yes |
| $168 | 360 | $B5:8EE2 |  | yes |
| $169 | 361 | $B5:8F05 |  | yes |
| $16A | 362 | $B5:8F0C |  | yes |
| $16B | 363 | $B5:8F13 |  | yes |
| $16C | 364 | $B5:8F1A | Altar 1 | yes |
| $16D | 365 | $B5:8F26 | Altar 2 | yes |
| $16E | 366 | $B5:8F32 | Altar 3 | yes |
| $16F | 367 | $B5:8F3E |  | yes |
| $170 | 368 | $B5:8F84 |  | yes |
| $171 | 369 | $B5:8FC1 |  | yes |
| $172 | 370 | $D0:0002 | Eklemata | yes |
| $173 | 371 | $D0:003F |  | yes |
| $174 | 372 | $D0:0050 |  | yes |
| $175 | 373 | $D0:0061 |  | yes |
| $176 | 374 | $D0:0072 |  | yes |
| $177 | 375 | $D0:0091 |  | yes |
| $178 | 376 | $D0:009D |  | yes |
| $179 | 377 | $D0:00AE |  | yes |
| $17A | 378 | $D0:00BF |  | yes |
| $17B | 379 | $D0:00D0 |  | yes |
| $17C | 380 | $D0:0111 |  | yes |
| $17D | 381 | $D0:0118 |  | yes |
| $17E | 382 | $D0:012D |  | yes |
| $17F | 383 | $D0:0134 |  | yes |
| $180 | 384 | $D0:0149 |  | yes |
| $181 | 385 | $D0:0150 |  | yes |
| $182 | 386 | $D0:0161 |  | yes |
| $183 | 387 | $D0:019A |  | yes |
| $184 | 388 | $D0:01AB |  | yes |
| $185 | 389 | $D0:01C0 |  | yes |
| $186 | 390 | $D0:01C7 |  | yes |
| $187 | 391 | $D0:01CE |  | yes |
| $188 | 392 | $D0:020B |  | yes |
| $189 | 393 | $D0:0212 |  | yes |
| $18A | 394 | $D0:0223 |  | yes |
| $18B | 395 | $D0:0234 |  | yes |
| $190 | 400 | $D0:0271 |  | yes |
| $191 | 401 | $D0:02AE |  | yes |
| $192 | 402 | $D0:02BF |  | yes |
| $193 | 403 | $D0:02D0 |  | yes |
| $194 | 404 | $D0:02E1 |  | yes |
| $195 | 405 | $D0:02F2 | Bridge | yes |
| $196 | 406 | $D0:0303 |  | yes |
| $197 | 407 | $D0:0314 |  | yes |
| $198 | 408 | $D0:0325 |  | yes |
| $199 | 409 | $D0:035E |  | yes |
| $19A | 410 | $D0:036A |  | yes |
| $19B | 411 | $D0:0376 |  | yes |
| $19C | 412 | $D0:0382 |  | yes |
| $19D | 413 | $D0:038E |  | yes |
| $19E | 414 | $D0:039F |  | yes |
| $19F | 415 | $D0:03B0 |  | yes |
| $1A0 | 416 | $D0:03C1 |  | yes |
| $1A2 | 418 | $D0:03D2 | Norfest | yes |
| $1A4 | 420 | $D0:03E3 | Louran | yes |
| $1A5 | 421 | $D0:042E | W Side | yes |
| $1A6 | 422 | $D0:043A | Square | yes |
| $1A7 | 423 | $D0:0446 | E Side | yes |
| $1A8 | 424 | $D0:0452 | N Side | yes |
| $1A9 | 425 | $D0:045E | Cemetery | yes |
| $1AA | 426 | $D0:046A | Guests | yes |
| $1AB | 427 | $D0:04AA | Front | yes |
| $1AC | 428 | $D0:04B1 | Dining | yes |
| $1AD | 429 | $D0:04B8 |  | yes |
| $1AE | 430 | $D0:04BF |  | yes |
| $1AF | 431 | $D0:04C6 |  | yes |
| $1B0 | 432 | $D0:04CD | Temjin's | yes |
| $1B1 | 433 | $D0:04D4 |  | yes |
| $1B2 | 434 | $D0:04DB |  | yes |
| $1B3 | 435 | $D0:04EB | Meilin's | yes |
| $1B4 | 436 | $D0:04F2 |  | yes |
| $1B5 | 437 | $D0:04F9 | Meilin's | yes |
| $1B6 | 438 | $D0:0500 |  | yes |
| $1B7 | 439 | $D0:0510 |  | yes |
| $1B8 | 440 | $D0:0517 |  | yes |
| $1B9 | 441 | $D0:051E |  | yes |
| $1BA | 442 | $D0:0525 |  | yes |
| $1BB | 443 | $D0:052C |  | yes |
| $1BC | 444 | $D0:0533 |  | yes |
| $1BD | 445 | $D0:053F | Ruins | yes |
| $1BE | 446 | $D0:054B | Storage | yes |
| $1BF | 447 | $D0:0557 |  | yes |
| $1C0 | 448 | $D0:0567 |  | yes |
| $1C1 | 449 | $D0:056E |  | yes |
| $1C2 | 450 | $D0:0575 | Mage's | yes |
| $1C3 | 451 | $D0:0585 |  | yes |
| $1C4 | 452 | $D0:058C |  | yes |
| $1C5 | 453 | $D0:0593 |  | yes |
| $1C6 | 454 | $D0:059A | Ruins | yes |
| $1C7 | 455 | $D0:05A6 |  | yes |
| $1C8 | 456 | $D0:05B2 |  | yes |
| $1C9 | 457 | $D0:05C2 |  | yes |
| $1CA | 458 | $D0:05C9 |  | yes |
| $1CB | 459 | $D0:05D0 |  | yes |
| $1CC | 460 | $D0:05E0 |  | yes |
| $1CD | 461 | $D0:05E7 |  | yes |
| $1CE | 462 | $D0:05EE |  | yes |
| $1CF | 463 | $D0:05F5 |  | yes |
| $1D0 | 464 | $D0:0601 |  | yes |
| $1D1 | 465 | $D0:060D |  | yes |
| $1D2 | 466 | $D0:061D |  | yes |
| $1D3 | 467 | $D0:0624 |  | yes |
| $1D4 | 468 | $D0:062B |  | yes |
| $1D5 | 469 | $D0:0632 |  | yes |
| $1D6 | 470 | $D0:066F | Castle | yes |
| $1D7 | 471 | $D0:06B4 |  | yes |
| $1D8 | 472 | $D0:06F1 | Hall | yes |
| $1D9 | 473 | $D0:0741 |  | yes |
| $1DA | 474 | $D0:0756 |  | yes |
| $1DB | 475 | $D0:075D |  | yes |
| $1DC | 476 | $D0:0764 | Library | yes |
| $1DD | 477 | $D0:0829 | Storage | yes |
| $1DE | 478 | $D0:0872 | Guards | yes |
| $1DF | 479 | $D0:0879 |  | yes |
| $1E0 | 480 | $D0:0880 | Dining | yes |
| $1E1 | 481 | $D0:0887 | Kitchen | yes |
| $1E2 | 482 | $D0:088E |  | yes |
| $1E3 | 483 | $D0:089F | Royalty | yes |
| $1E4 | 484 | $D0:08B0 | Chapel | yes |
| $1E5 | 485 | $D0:08C1 |  | yes |
| $1E6 | 486 | $D0:08D2 | Chamber | yes |
| $1E7 | 487 | $D0:08E3 |  | yes |
| $1E8 | 488 | $D0:08F4 |  | yes |
| $1E9 | 489 | $D0:0905 |  | yes |
| $1EA | 490 | $D0:0911 | Chapel | yes |
| $1EB | 491 | $D0:094A |  | yes |
| $1EC | 492 | $D0:098F |  | yes |
| $1ED | 493 | $D0:09B3 |  | yes |
| $1EE | 494 | $D0:09C3 |  | yes |
| $1EF | 495 | $D0:09CA |  | no (→ $1ED) |
| $1F0 | 496 | $D0:09D1 |  | yes |
| $1F1 | 497 | $D0:09E1 |  | yes |
| $1F2 | 498 | $D0:09E8 |  | yes |
| $1F3 | 499 | $D0:09EF |  | yes |
| $1F4 | 500 | $D0:09F6 | Storkolm | yes |
| $1F5 | 501 | $D0:09FD |  | yes |
| $1F6 | 502 | $D0:0A04 |  | yes |
| $1F7 | 503 | $D0:0A0B | Elle's | yes |
| $1F8 | 504 | $D0:0A26 |  | yes |
| $1F9 | 505 | $D0:0A2D |  | yes |
| $1FA | 506 | $D0:0A34 |  | yes |
| $1FB | 507 | $D0:0A3B |  | yes |
| $1FC | 508 | $D0:0A42 |  | yes |
| $1FD | 509 | $D0:0A49 |  | yes |
| $1FE | 510 | $D0:0A50 |  | yes |
| $1FF | 511 | $D0:0A57 |  | yes |
| $200 | 512 | $D0:0A5E |  | yes |
| $201 | 513 | $D0:0A65 |  | yes |
| $202 | 514 | $D0:0A6C |  | yes |
| $203 | 515 | $D0:0A73 |  | yes |
| $204 | 516 | $D0:0A7A |  | yes |
| $205 | 517 | $D0:0A88 | Dryvale | yes |
| $206 | 518 | $D0:0AC5 | Taklama | yes |
| $207 | 519 | $D0:0AD8 | Gobi | no (→ $002) |
| $208 | 520 | $DB:0D4A | Guiana | yes |
| $209 | 521 | $DB:0D5B | Airsrock | yes |
| $212 | 530 | $DB:0D67 | Canyon | yes |
| $213 | 531 | $DB:0DCB |  | yes |
| $214 | 532 | $DB:0DD7 |  | yes |
| $215 | 533 | $DB:0DE3 |  | yes |
| $216 | 534 | $DB:0DEF |  | yes |
| $217 | 535 | $DB:0DFB |  | yes |
| $218 | 536 | $DB:0E07 |  | yes |
| $219 | 537 | $DB:0E13 |  | yes |
| $21A | 538 | $DB:0E1F |  | yes |
| $21B | 539 | $DB:0E45 | Cavern | yes |
| $21C | 540 | $B5:89FC | Tower | yes |
| $21D | 541 | $B5:8A39 |  | yes |
| $21E | 542 | $B5:8A4A |  | yes |
| $21F | 543 | $B5:8A5B |  | yes |
| $220 | 544 | $B5:8A6C |  | yes |
| $226 | 550 | $DB:0E51 | Elevator | yes |
| $227 | 551 | $DB:0E8E | Lab 1F | yes |
| $228 | 552 | $DB:0ECA |  | yes |
| $229 | 553 | $DB:0EDB |  | yes |
| $22A | 554 | $DB:0EE7 |  | yes |
| $22B | 555 | $DB:0EF8 |  | yes |
| $22C | 556 | $DB:0F09 |  | yes |
| $22D | 557 | $DB:0F1A |  | yes |
| $22E | 558 | $DB:0F2B |  | yes |
| $22F | 559 | $DB:0F3C |  | yes |
| $230 | 560 | $DB:0F4D |  | yes |
| $231 | 561 | $DB:0F5E |  | yes |
| $23A | 570 | $DB:0FA4 |  | yes |
| $23B | 571 | $DB:0FD1 |  | yes |
| $23C | 572 | $DB:0FD8 |  | yes |
| $23D | 573 | $DB:0FDF |  | yes |
| $23E | 574 | $DB:0FF8 |  | yes |
| $23F | 575 | $DB:0FFF |  | yes |
| $240 | 576 | $DB:1006 |  | yes |
| $241 | 577 | $DB:100D |  | yes |
| $242 | 578 | $DB:1014 |  | yes |
| $243 | 579 | $DB:103D |  | yes |
| $244 | 580 | $DB:1052 |  | yes |
| $245 | 581 | $DB:106B |  | yes |
| $246 | 582 | $DB:1072 |  | yes |
| $247 | 583 | $DB:1079 |  | yes |
| $248 | 584 | $DB:1092 |  | yes |
| $249 | 585 | $DB:1099 |  | yes |
| $24A | 586 | $DB:10A0 |  | yes |
| $24B | 587 | $DB:10A7 |  | yes |
| $24C | 588 | $DB:10BC |  | yes |
| $24E | 590 | $EE:074E | Sewer | yes |
| $24F | 591 | $EE:077A |  | yes |
| $250 | 592 | $EE:0781 |  | yes |
| $251 | 593 | $EE:0788 |  | yes |
| $252 | 594 | $EE:078F | Control | yes |
| $253 | 595 | $EE:0796 |  | yes |
| $254 | 596 | $EE:079D | Pond | yes |
| $255 | 597 | $EE:07A9 |  | yes |
| $256 | 598 | $EE:07B5 |  | yes |
| $258 | 600 | $EE:07C1 | Labtower | yes |
| $259 | 601 | $DB:10F9 |  | yes |
| $25A | 602 | $DB:1100 |  | yes |
| $25B | 603 | $DB:1107 |  | yes |
| $25C | 604 | $DB:110E |  | yes |
| $25D | 605 | $DB:1115 |  | yes |
| $25E | 606 | $DB:111C |  | yes |
| $25F | 607 | $DB:112C |  | yes |
| $260 | 608 | $DB:1133 |  | yes |
| $261 | 609 | $DB:113A |  | yes |
| $262 | 610 | $DB:1141 |  | yes |
| $263 | 611 | $DB:1182 |  | yes |
| $264 | 612 | $DB:1189 |  | yes |
| $265 | 613 | $DB:1199 |  | yes |
| $266 | 614 | $DB:11A0 |  | yes |
| $267 | 615 | $DB:11A7 |  | yes |
| $268 | 616 | $DB:11B7 |  | yes |
| $269 | 617 | $DB:11BE |  | yes |
| $26A | 618 | $DB:11C5 |  | yes |
| $26B | 619 | $DB:11CC |  | yes |
| $26C | 620 | $DB:11D3 |  | yes |
| $26D | 621 | $DB:11DF |  | yes |
| $26E | 622 | $DB:11EF |  | yes |
| $26F | 623 | $DB:11F6 |  | yes |
| $270 | 624 | $DB:11FD |  | yes |
| $276 | 630 | $D0:099B |  | yes |
| $277 | 631 | $D0:09A7 |  | yes |
| $27A | 634 | $D0:0AEB | Sahara | yes |
| $27B | 635 | $DB:1204 |  | yes |
| $27C | 636 | $DB:1218 |  | yes |
| $27D | 637 | $DB:122C |  | yes |
| $280 | 640 | $EE:0B8C |  | yes |
| $281 | 641 | $EE:0BC9 |  | yes |
| $282 | 642 | $EE:0C0F |  | yes |
| $28A | 650 | $DB:1245 |  | yes |
| $28B | 651 | $DB:128F |  | yes |
| $28C | 652 | $DB:129B |  | yes |
| $28D | 653 | $DB:12EB |  | yes |
| $28E | 654 | $DB:1330 |  | yes |
| $28F | 655 | $DB:1341 |  | yes |
| $290 | 656 | $DB:1352 |  | yes |
| $291 | 657 | $DB:1363 |  | yes |
| $292 | 658 | $DB:1374 |  | yes |
| $293 | 659 | $DB:1385 |  | yes |
| $294 | 660 | $DB:1396 |  | yes |
| $295 | 661 | $DB:13A7 |  | yes |
| $296 | 662 | $DB:13B8 |  | yes |
| $2BC | 700 | $EE:0937 | Polynese | yes |
| $2BD | 701 | $EE:0957 |  | yes |
| $2BE | 702 | $EE:0972 |  | yes |
| $2BF | 703 | $EE:0992 |  | yes |
| $2C0 | 704 | $EE:09AD |  | yes |
| $2C1 | 705 | $EE:09B0 |  | yes |
| $2C2 | 706 | $EE:09B3 |  | yes |
| $2C3 | 707 | $EE:09B6 |  | yes |
| $2C4 | 708 | $EE:09CA |  | yes |
| $2C5 | 709 | $EE:09DE |  | yes |
| $2C6 | 710 | $EE:09F2 |  | yes |
| $2C7 | 711 | $EE:09F5 |  | yes |
| $2C9 | 713 | $EE:0A15 |  | yes |
| $2CA | 714 | $EE:0A2E | Mush | yes |
| $2CC | 716 | $EE:0A4E |  | yes |
| $2CD | 717 | $EE:0A69 |  | yes |
| $2CF | 719 | $EE:0A7D |  | yes |
| $2D0 | 720 | $EE:0A96 |  | yes |
| $2D2 | 722 | $EE:0AAA | Gumin | yes |
| $2D3 | 723 | $EE:0ACA |  | yes |
| $2D5 | 725 | $EE:0AEA |  | yes |
| $2D6 | 726 | $EE:0AFE |  | yes |
| $2D7 | 727 | $EE:0B12 |  | yes |
| $2DA | 730 | $EE:0B2D |  | yes |
| $2DB | 731 | $EE:0B46 |  | yes |
| $2DC | 732 | $EE:0B5F |  | yes |
| $2E0 | 736 | $EE:0B73 |  | yes |
| $320 | 800 | $DB:04AC |  | yes |
| $321 | 801 | $DB:04BA |  | yes |
| $322 | 802 | $DB:04C8 |  | yes |
| $323 | 803 | $DB:04D6 | Jean's | yes |
| $324 | 804 | $DB:04F2 |  | yes |
| $325 | 805 | $DB:0500 |  | yes |
| $326 | 806 | $DB:050E | Winery | yes |
| $327 | 807 | $DB:051C |  | yes |
| $328 | 808 | $EE:0806 | Dev. Dept | yes |
| $329 | 809 | $EE:081B | Sound | yes |
| $32A | 810 | $EE:0822 | General | yes |
| $32B | 811 | $EE:0829 | Quintet | yes |
| $32C | 812 | $EE:0830 | Pres. | yes |
| $32D | 813 | $EE:0837 | Planning | yes |
| $32E | 814 | $EE:083E | Graphic | yes |
| $32F | 815 | $EE:087E | Races | yes |
| $330 | 816 | $DB:052A |  | yes |
| $331 | 817 | $DB:0538 | Papilo's | yes |
| $332 | 818 | $DB:0546 |  | yes |
| $333 | 819 | $DB:0554 |  | yes |
| $334 | 820 | $DB:0570 |  | yes |
| $335 | 821 | $DB:057E |  | yes |
| $336 | 822 | $DB:058C |  | yes |
| $337 | 823 | $DB:059A |  | yes |
| $338 | 824 | $DB:05A8 |  | yes |
| $339 | 825 | $DB:05B6 |  | yes |
| $33A | 826 | $DB:05C4 |  | yes |
| $33B | 827 | $DB:05D2 |  | yes |
| $33C | 828 | $DB:05E0 |  | yes |
| $33D | 829 | $DB:05EE |  | yes |
| $33E | 830 | $DB:05FC |  | yes |
| $33F | 831 | $DB:060A | Home | yes |
| $340 | 832 | $DB:0618 |  | yes |
| $341 | 833 | $DB:0626 |  | yes |
| $342 | 834 | $DB:0634 |  | yes |
| $343 | 835 | $DB:0642 | Marily's | yes |
| $344 | 836 | $DB:065E | Tourist | yes |
| $345 | 837 | $DB:066C |  | yes |
| $346 | 838 | $DB:067A | Police | yes |
| $347 | 839 | $DB:0688 |  | yes |
| $348 | 840 | $DB:0696 | Jail | yes |
| $349 | 841 | $DB:069D | Furn. | yes |
| $34A | 842 | $DB:06AB | Realtor | yes |
| $34B | 843 | $DB:06B9 | Freedom | yes |
| $34C | 844 | $DB:0715 | Eddy's | yes |
| $34D | 845 | $DB:0771 | Bell's | yes |
| $34E | 846 | $DB:077F | Kidsgart | yes |
| $34F | 847 | $DB:078D | Pub | yes |
| $350 | 848 | $DB:079B | Inn | yes |
| $351 | 849 | $DB:07A9 |  | yes |
| $352 | 850 | $DB:07B7 | Merchant | yes |
| $353 | 851 | $DB:07D1 | Magishop | yes |
| $354 | 852 | $DB:07EB | Stoma's | yes |
| $355 | 853 | $DB:07F9 | 3 girls' | yes |
| $356 | 854 | $DB:0807 | Freedom | yes |
| $357 | 855 | $DB:0818 | Eddy's | yes |
| $358 | 856 | $DB:0834 |  | yes |
| $359 | 857 | $DB:0842 | Bell's | yes |
| $35A | 858 | $DB:0850 |  | yes |
| $35B | 859 | $DB:085E | Kidsgart | yes |
| $35C | 860 | $DB:086C |  | yes |
| $35D | 861 | $DB:087A | Stoma's | yes |
| $35E | 862 | $DB:0888 |  | yes |
| $35F | 863 | $DB:0896 | 3 girls' | yes |
| $360 | 864 | $DB:08A4 |  | yes |
| $361 | 865 | $DB:08B2 | Inn | yes |
| $362 | 866 | $DB:08CE |  | yes |
| $363 | 867 | $DB:08DC |  | yes |
| $364 | 868 | $DB:08EA |  | yes |
| $365 | 869 | $DB:08F8 |  | yes |
| $366 | 870 | $DB:0906 | Pub | yes |
| $367 | 871 | $DB:0914 | Store | yes |
| $368 | 872 | $DB:092E | Magishop | yes |
| $369 | 873 | $DB:0948 | Weapons | yes |
| $36A | 874 | $DB:0962 | Armor | yes |
| $36B | 875 | $DB:097C | Blk Mkt | yes |
| $36C | 876 | $DB:0996 | Police | yes |
| $36D | 877 | $DB:09A4 | Jail | yes |
| $36E | 878 | $DB:09AB | Tourist | yes |
| $36F | 879 | $DB:09B9 | Freedom | yes |
| $370 | 880 | $DB:09D5 | Eddy's | yes |
| $371 | 881 | $DB:09F9 |  | yes |
| $372 | 882 | $DB:0A07 | Bell's | yes |
| $373 | 883 | $DB:0A15 |  | yes |
| $374 | 884 | $DB:0A23 | Kidsgart | yes |
| $375 | 885 | $DB:0A31 |  | yes |
| $376 | 886 | $DB:0A3F | Lobby | yes |
| $377 | 887 | $DB:0A4D |  | yes |
| $378 | 888 | $DB:0A5B |  | yes |
| $379 | 889 | $DB:0A69 |  | yes |
| $37A | 890 | $DB:0A77 |  | yes |
| $37B | 891 | $DB:0A85 |  | yes |
| $37C | 892 | $DB:0A93 | Pub | yes |
| $37D | 893 | $DB:0AA1 | Entrance | yes |
| $37E | 894 | $DB:0ABD | Store | yes |
| $37F | 895 | $DB:0AD7 | Magishop | yes |
| $380 | 896 | $DB:0AF1 | Weapons | yes |
| $381 | 897 | $DB:0B0B | Armor | yes |
| $382 | 898 | $DB:0B25 | Blk Mkt | yes |
| $383 | 899 | $DB:0B3F | Police | yes |
| $384 | 900 | $DB:0B4D | Jail | yes |
| $385 | 901 | $DB:0B54 | Tourist | yes |
| $386 | 902 | $DB:0B62 |  | yes |
| $387 | 903 | $DB:0B7E | Stoma's | yes |
| $388 | 904 | $DB:0B8C |  | yes |
| $389 | 905 | $DB:0B9A |  | yes |
| $38A | 906 | $DB:0BA8 | 3 girls' | yes |
| $38B | 907 | $DB:0BB6 |  | yes |
| $38C | 908 | $DB:0BC4 | Indus R | yes |
| $38D | 909 | $DB:0BD0 | Indus R | yes |
| $38E | 910 | $DB:0BDC | Litz | yes |
| $38F | 911 | $DB:0BF4 | Church | no (→ $38E) |
| $390 | 912 | $DB:0C10 | Merchant | no (→ $38E) |
| $391 | 913 | $DB:0C23 |  | yes |
| $392 | 914 | $DB:0C2A | Inn | yes |
| $393 | 915 | $DB:0C31 |  | no (→ $38E) |
| $394 | 916 | $DB:0C38 |  | yes |
| $395 | 917 | $DB:0C3F | Hospital | yes |
| $396 | 918 | $DB:0C46 |  | yes |
| $397 | 919 | $DB:0C4D |  | yes |
| $398 | 920 | $DB:0C54 | Crafts | no (→ $38E) |
| $399 | 921 | $DB:0C5B | Litz | yes |
| $39A | 922 | $DB:0C73 |  | no (→ $399) |
| $39B | 923 | $DB:0C8F |  | no (→ $39A) |
| $39C | 924 | $DB:0C96 | Merchant | yes |
| $39D | 925 | $DB:0CA9 |  | yes |
| $39E | 926 | $DB:0CB0 | Inn | no (→ $399) |
| $39F | 927 | $DB:0CB7 |  | yes |
| $3A0 | 928 | $DB:0CBE |  | yes |
| $3A1 | 929 | $DB:0CC5 | Crafts | yes |
| $3A2 | 930 | $DB:0CCC | Cannery | no (→ $399) |
| $3A3 | 931 | $DB:0CD3 |  | yes |
| $3A4 | 932 | $DB:0CDA |  | no (→ $3A6) |
| $3A5 | 933 | $DB:0CE1 |  | yes |
| $3A6 | 934 | $DB:0CE8 | Hospital | no (→ $399) |
| $3A7 | 935 | $DB:0CEF |  | yes |
| $3A8 | 936 | $DB:0CF6 |  | yes |
| $3A9 | 937 | $EE:088F | Litz | yes |
| $3AA | 938 | $EE:08CE | Freedom | yes |
| $3AB | 939 | $EE:08DF | Liotto | yes |
| $3AC | 940 | $EE:08F0 |  | yes |
| $3AD | 941 | $EE:091F |  | yes |
| $3AE | 942 | $EE:0002 | Nirlake | yes |
| $3AF | 943 | $EE:001E |  | no (→ $3B9) |
| $3B0 | 944 | $EE:003A |  | yes |
| $3B1 | 945 | $EE:005A |  | yes |
| $3B2 | 946 | $EE:0061 |  | yes |
| $3B3 | 947 | $EE:0068 |  | yes |
| $3B4 | 948 | $EE:006F |  | yes |
| $3B5 | 949 | $EE:0076 |  | yes |
| $3B6 | 950 | $EE:007D |  | yes |
| $3B7 | 951 | $EE:0084 |  | yes |
| $3B8 | 952 | $EE:008B |  | yes |
| $3B9 | 953 | $EE:0092 |  | yes |
| $3BA | 954 | $EE:0099 | Nirlake | yes |
| $3BB | 955 | $EE:00BD | Fortunes | no (→ $3BC) |
| $3BC | 956 | $EE:00C4 | Liotto | yes |
| $3BD | 957 | $EE:0116 |  | yes |
| $3BE | 958 | $EE:0127 |  | yes |
| $3BF | 959 | $EE:016A |  | yes |
| $3C0 | 960 | $EE:0171 | Store | yes |
| $3C1 | 961 | $EE:0184 | Inn | yes |
| $3C2 | 962 | $EE:018B |  | yes |
| $3C3 | 963 | $EE:0192 |  | yes |
| $3C4 | 964 | $EE:0199 |  | yes |
| $3C5 | 965 | $EE:01A0 |  | yes |
| $3C6 | 966 | $EE:01A7 |  | yes |
| $3C7 | 967 | $EE:0853 |  | yes |
| $3C8 | 968 | $EE:01AE | Yunkou | yes |
| $3C9 | 969 | $EE:01EF | Medicine | yes |
| $3CA | 970 | $EE:0232 |  | yes |
| $3CB | 971 | $EE:0239 | Lon's | yes |
| $3CC | 972 | $EE:0240 |  | yes |
| $3CD | 973 | $EE:0247 |  | yes |
| $3CE | 974 | $EE:024E | Yunkou | yes |
| $3CF | 975 | $EE:0255 |  | yes |
| $3D0 | 976 | $EE:025C |  | yes |
| $3D1 | 977 | $EE:027F |  | yes |
| $3D2 | 978 | $EE:0286 |  | yes |
| $3D3 | 979 | $EE:028D |  | yes |
| $3D4 | 980 | $EE:0294 |  | yes |
| $3D5 | 981 | $EE:029B | Magishop | yes |
| $3D6 | 982 | $EE:02C3 | Store | yes |
| $3D7 | 983 | $EE:02CA | Fortunes | no (→ $3C8) |
| $3D8 | 984 | $EE:02D1 | Neotokio | yes |
| $3D9 | 985 | $EE:0309 | Police | yes |
| $3DA | 986 | $EE:0335 |  | yes |
| $3DB | 987 | $EE:033C | News | yes |
| $3DC | 988 | $EE:0343 |  | yes |
| $3DD | 989 | $EE:034A | Hotel | yes |
| $3DE | 990 | $EE:0351 |  | yes |
| $3DF | 991 | $EE:0358 | Cabaret | yes |
| $3E0 | 992 | $EE:035F |  | yes |
| $3E1 | 993 | $EE:0366 | Noodles | yes |
| $3E2 | 994 | $EE:037B | Pub | yes |
| $3E3 | 995 | $EE:0382 |  | yes |
| $3E4 | 996 | $EE:0389 |  | yes |
| $3E5 | 997 | $EE:0390 |  | yes |
| $3E6 | 998 | $EE:0397 |  | yes |
| $3E7 | 999 | $EE:039E |  | yes |
| $3E8 | 1000 | $EE:03A5 |  | yes |
| $3E9 | 1001 | $EE:03AC |  | yes |
| $3EA | 1002 | $EE:03B3 | Antiques | yes |
| $3EC | 1004 | $EE:03BA | Suncoast | yes |
| $3ED | 1005 | $EE:03F7 |  | yes |
| $3EE | 1006 | $EE:0413 | Merchant | yes |
| $3EF | 1007 | $EE:0426 |  | yes |
| $3F0 | 1008 | $EE:0469 | Tourist | yes |
| $3F1 | 1009 | $EE:0470 |  | yes |
| $3F2 | 1010 | $EE:0477 |  | yes |
| $3F3 | 1011 | $EE:047E |  | yes |
| $3F4 | 1012 | $EE:0485 |  | yes |
| $3F5 | 1013 | $EE:048C |  | yes |
| $3F6 | 1014 | $EE:0493 |  | yes |
| $3F7 | 1015 | $EE:049A |  | yes |
| $3F8 | 1016 | $EE:04A1 | Square | yes |
| $3F9 | 1017 | $EE:04A8 |  | yes |
| $3FA | 1018 | $EE:04AF | Suncoast | yes |
| $3FB | 1019 | $EE:04CB | Zoo | yes |
| $3FC | 1020 | $EE:04E7 | Magishop | yes |
| $3FD | 1021 | $EE:04FE |  | yes |
| $3FE | 1022 | $EE:0522 | Tourist | yes |
| $3FF | 1023 | $EE:0529 |  | yes |
| $400 | 1024 | $EE:0530 |  | yes |
| $401 | 1025 | $EE:0537 |  | yes |
| $402 | 1026 | $EE:053E | Merchant | yes |
| $403 | 1027 | $EE:0555 |  | yes |
| $404 | 1028 | $EE:055C |  | yes |
| $405 | 1029 | $EE:0563 |  | yes |
| $406 | 1030 | $EE:056A |  | yes |
| $407 | 1031 | $EE:0571 |  | yes |
| $408 | 1032 | $EE:0578 |  | yes |
| $40C | 1036 | $EE:057F | Mosque | yes |
| $40D | 1037 | $EE:05B8 |  | yes |
| $40E | 1038 | $EE:05F5 |  | yes |
| $40F | 1039 | $EE:05FC |  | yes |
| $410 | 1040 | $EE:0603 | Domicile | yes |
| $411 | 1041 | $EE:060A |  | yes |
| $412 | 1042 | $EE:0611 |  | yes |
| $413 | 1043 | $EE:0618 |  | yes |
| $414 | 1044 | $EE:061F |  | yes |
| $415 | 1045 | $EE:0626 | Stopover | yes |
| $416 | 1046 | $EE:0645 | Stopover | yes |
| $417 | 1047 | $EE:0660 | Stopover | yes |
| $418 | 1048 | $EE:067F | Stopover | yes |
| $419 | 1049 | $EE:0693 |  | yes |
| $41A | 1050 | $EE:069A |  | yes |
| $41B | 1051 | $EE:06C4 |  | yes |
| $41C | 1052 | $EE:06D3 |  | yes |
| $41D | 1053 | $EE:06E2 |  | yes |
| $41E | 1054 | $9A:8E58 |  | yes |
| $41F | 1055 | $9A:8E77 |  | yes |
| $420 | 1056 | $9A:8EA2 |  | yes |
| $421 | 1057 | $9A:8EC1 |  | yes |
| $422 | 1058 | $9A:8EE4 |  | yes |
| $423 | 1059 | $9A:8EEB |  | yes |
| $424 | 1060 | $9A:8EF2 |  | yes |
| $425 | 1061 | $9A:8EF9 |  | yes |
| $426 | 1062 | $9A:8F18 |  | yes |
| $427 | 1063 | $9A:8F37 |  | yes |
| $428 | 1064 | $9A:8F5A |  | yes |
| $429 | 1065 | $9A:8F61 |  | yes |
| $42A | 1066 | $9A:8F68 |  | yes |
| $42B | 1067 | $9A:8F6F |  | yes |
| $42C | 1068 | $9A:8F76 |  | yes |
| $42D | 1069 | $9A:8F99 |  | yes |
| $42E | 1070 | $9A:8FA0 |  | yes |
| $42F | 1071 | $9A:8FA7 |  | yes |
| $430 | 1072 | $9A:8FC0 |  | yes |
| $431 | 1073 | $9A:8FD9 |  | yes |
| $432 | 1074 | $9A:8FFC |  | yes |
| $433 | 1075 | $9A:9003 |  | yes |
| $434 | 1076 | $9A:900A |  | yes |
| $435 | 1077 | $DB:0CFD |  | yes |
| $436 | 1078 | $9A:9011 |  | yes |
| $437 | 1079 | $9A:9031 |  | yes |
| $438 | 1080 | $9A:9038 |  | yes |
| $439 | 1081 | $9A:903F |  | yes |
| $43A | 1082 | $9A:9046 |  | yes |
| $43B | 1083 | $9A:904D |  | yes |
| $43C | 1084 | $9A:9054 |  | yes |
| $43D | 1085 | $9A:905B | Merchant | yes |
| $43E | 1086 | $9A:906E |  | yes |
| $43F | 1087 | $9A:9075 |  | yes |
| $440 | 1088 | $9A:907C |  | yes |
| $441 | 1089 | $9A:9083 |  | yes |
| $442 | 1090 | $9A:908A |  | yes |
| $443 | 1091 | $9A:9091 |  | yes |
| $444 | 1092 | $9A:90B1 |  | yes |
| $445 | 1093 | $9A:90B8 |  | yes |
| $446 | 1094 | $9A:90BF |  | yes |
| $447 | 1095 | $9A:90C6 |  | yes |
| $448 | 1096 | $9A:90CD |  | yes |
| $449 | 1097 | $9A:90E9 |  | yes |
| $44A | 1098 | $9A:9101 | Rich's | yes |
| $44B | 1099 | $9A:9121 |  | yes |
| $44C | 1100 | $9A:9145 |  | yes |
| $44D | 1101 | $9A:914C |  | yes |
| $44E | 1102 | $9A:9153 |  | yes |
| $44F | 1103 | $9A:9166 |  | yes |
