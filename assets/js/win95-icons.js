/* ==========================================================================
   Windows 95 Pixel-Art Icon Library (16x16 & 24x24 crisp VGA grids)
   Generates sharp, pixel-aligned SVGs with shape-rendering="crispEdges".
   ========================================================================== */
(function (global) {
  'use strict';

  var PALETTE = {
    '.': null,
    'K': '#000000', // Black
    'D': '#404040', // Dark Charcoal
    'G': '#808080', // Win95 Dark Gray
    'S': '#c0c0c0', // Win95 Silver
    'L': '#dfdfdf', // Light Gray
    'W': '#ffffff', // White
    'N': '#000080', // Win95 Navy
    'B': '#0000ff', // Blue
    'C': '#00ffff', // Cyan
    'T': '#008080', // Win95 Teal
    'A': '#5ca0d3', // Soft Sky Blue
    'E': '#008000', // Dark Green
    'M': '#00ff00', // Lime Green
    'R': '#ff0000', // Bright Red
    'H': '#800000', // Maroon
    'Y': '#ffff00', // Yellow
    'O': '#c08000', // Ochre / Gold
    'P': '#ffff99', // Pale Yellow / Cream
    'U': '#808000', // Olive / Dark Gold
    'F': '#ff6600', // Orange (Substack)
    'V': '#800080', // Purple
    'I': '#a87038', // Wood Brown
    'J': '#684018', // Dark Wood
    'Q': '#e0d8c0', // Beige CRT
    'r': '#ef3824', // Start Flag Red
    'g': '#5bc76d', // Start Flag Green
    'b': '#004ca8', // Start Flag Blue
    'y': '#f6e71c'  // Start Flag Yellow
  };

  // Every matrix is 16x16 exact characters for pixel-perfect Win95 clarity.
  var ICONS = {
    // Classic Win95 CRT Computer ("Home / My Computer")
    home: [
      '................',
      '..KKKKKKKKKKKK..',
      '.KQWWWWWWWWWWQK.',
      '.KWKKKKKKKKKKQK.',
      '.KWKTTTTTTTTKQK.',
      '.KWKTTWWWWTTKQK.',
      '.KWKTTWNNWTTKQK.',
      '.KWKTTWWWWTTKQK.',
      '.KWKTTTTTTTTKQK.',
      '.KWKKKKKKKKKKQK.',
      '.KQQQQQQQQMQQQK.',
      '..KKKKKKKKKKKK..',
      '.....KQQQQK.....',
      '.KKKKKKKKKKKKKK.',
      '.KQQQQQKKKQQQMK.',
      '.KKKKKKKKKKKKKK.'
    ],

    // Classic Win95 Yellow Manila Folder + Magnifying Glass ("Research")
    research: [
      '................',
      '.KKKKKK.........',
      'KYYYYYYK........',
      'KYYYYYYYKKKKKK..',
      'KYYYYYYYYYYYYYK.',
      'KYWWWWWWYYYYYYK.',
      'KYWKKWKKYKKKKYK.',
      'KYWWWWWWKCCCKYK.',
      'KYYYYYYKCCWCKYK.',
      'KYYYYYYKCCCKYYK.',
      'KYYYYYYYKCKKKYK.',
      'KOOOOOOOOOKKIIK.',
      '.KKKKKKKKKK.KIK.',
      '.............KK.',
      '................',
      '................'
    ],

    // Stack of Manuscripts with Red PDF Header ("Preprints")
    preprints: [
      '................',
      '....KKKKKKKK....',
      '...KWWWWWWKWK...',
      '...KWRRRRWWKK...',
      '..KKKKWWWWWWWK..',
      '.KWWWWKKKWWWWK..',
      '.KWRRRRWKGGGGK..',
      '.KWWWWWWKWWWWK..',
      '.KWKKKKWKGGGGK..',
      '.KWWWWWWKWWWWK..',
      '.KWKKKKWKGGGGK..',
      '.KWWWWWWKWWWWK..',
      '.KWKKKWWKKKKKK..',
      '.KWWWWWWK.......',
      '.KKKKKKKK.......',
      '................'
    ],

    // Classroom Chalkboard with Graph & Chalk ("Teaching")
    teaching: [
      '................',
      '.KKKKKKKKKKKKKK.',
      'KIIIIIIIIIIIIIIK',
      'KIKEEEEEEEEEEKIK',
      'KIKEWEEEEEEEWKIK',
      'KIKEWWEEEEEWWKIK',
      'KIKEWEEWEEWEWKIK',
      'KIKEWEEEWWEEWKIK',
      'KIKEWEEEEEEEWKIK',
      'KIKEWWWWWWWWWKIK',
      'KIKEEEEEEEEEEKIK',
      'KIKKKKKKKKKKKKIK',
      'KIIIIWWIIIYYIIIK',
      '.KKKKKKKKKKKKKK.',
      '....KJ....JK....',
      '...KK......KK...'
    ],

    // Curriculum Vitae Document with Blue Header & Portrait ("CV")
    cv: [
      '................',
      '..KKKKKKKKKK....',
      '..KWWWWWWWWKK...',
      '..KWNNNNNNKWK...',
      '..KWNNNNNNKKKK..',
      '..KWWWWWWWWWWK..',
      '..KWNNNWKKKKWK..',
      '..KWNANWWWWWWK..',
      '..KWNNNWKKKKWK..',
      '..KWWWWWWWWWWK..',
      '..KWKKKKKKKKWK..',
      '..KWWWWWWWWWWK..',
      '..KWKKKKKKWWWK..',
      '..KWWWWWWWWWWK..',
      '..KKKKKKKKKKKK..',
      '................'
    ],

    // Yellow Legal Pad & Fountain Pen ("Blog")
    blog: [
      '................',
      '..KKKKKKKKK.....',
      '..KRRRRRRRK..KK.',
      '..KPPPPPPPK.KNYK',
      '..KPGGGGPPKKNYK.',
      '..KPPPPPPPKNYK..',
      '..KPGGGGPKNYK...',
      '..KPPPPPKNYK....',
      '..KPGGGKNYKK....',
      '..KPPPKNYKPK....',
      '..KPPKWWKPPK....',
      '..KPPKKPPGGK....',
      '..KPPPPPPPPK....',
      '..KPPPPPPPPK....',
      '..KKKKKKKKKK....',
      '................'
    ],

    // Open Folder with Math Theorem Sheets ("Abstracts & Overviews")
    overviews: [
      '................',
      '....KKKKKKK.....',
      '...KWWWWWWWK....',
      '.KKKWNNWNNWK....',
      'KYYKWWNWWWNK....',
      'KYYKWWWWWWWK....',
      'KYYYKKKKKKKKKK..',
      'KYYYYYYYYYYYYYK.',
      'KYYKKKKKKKKKKYK.',
      'KYYKWWWWWWWWKYK.',
      'KYYKWNWNNWNWKYK.',
      'KYYKWWWWWWWWKYK.',
      'KOOOKKKKKKKKOOK.',
      '.KKKKKKKKKKKKK..',
      '................',
      '................'
    ],

    // Iconic Win95 Disk Defragmenter: Hard Drive + Colored Clusters ("Defragment")
    defrag: [
      '................',
      '.KKKKKKKKKKKKKK.',
      '.KWWNNNNCCWWCCK.',
      '.KWWNNNNCCWWCCK.',
      '.KWWNNRRWWMMWWK.',
      '.KWWCCWWNNCCWWK.',
      '.KKKKKKKKKKKKKK.',
      '....KSSSSSSK....',
      '.KKKKKKKKKKKKKK.',
      'KLLLLLLLLLLLLLLK',
      'KSSSSSSSSSSSSSSK',
      'KSGGGGGGGGGGSMSK',
      'KSSSSSSSSSSSSSSK',
      'KGGGGGGGGGGGGGGK',
      '.KKKKKKKKKKKKKK.',
      '................'
    ],

    // Classic Win95 Turquoise-Spiral Notepad ("Reviewer 2.txt")
    notepad: [
      '................',
      '..K.K.K.K.K.K...',
      '.KTTTTTTTTTTTTK.',
      '.KTTTTTTTTTTTTK.',
      '.KWWWWWWWWWWWWK.',
      '.KWKKKKKKKKWWWK.',
      '.KWWWWWWWWWWWWK.',
      '.KWKKKKKKKWWWWK.',
      '.KWWWWWWWWWWWWK.',
      '.KWKKKKKKKKKWWK.',
      '.KWWWWWWWWWWWWK.',
      '.KWKKKKKWWKKWWK.',
      '.KWWWWWWWWWWKWK.',
      '.KWWWWWWWWWWKK..',
      '.KKKKKKKKKKKK...',
      '................'
    ],

    // Classic Win95 Recycle Bin (Full)
    recycle: [
      '................',
      '....KKK..KKK....',
      '...KWWWKWWWK....',
      '..KKKKKKKKKKKK..',
      '.KLLLLLLLLLLLLK.',
      '..KSSSSSSSSSSK..',
      '..KSGEEESEEGSK..',
      '..KSEWSGGEWSSK..',
      '..KSEGGGGGGESK..',
      '..KSGEESEEGGSK..',
      '..KSGGEEEEEGSK..',
      '..KSGGGGGGGGSK..',
      '...KSSSSSSSSK...',
      '...KGGGGGGGGK...',
      '....KKKKKKKK....',
      '................'
    ],

    // Empty Recycle Bin
    'recycle-empty': [
      '................',
      '................',
      '................',
      '..KKKKKKKKKKKK..',
      '.KLLLLLLLLLLLLK.',
      '..KSSSSSSSSSSK..',
      '..KSGEEESEEGSK..',
      '..KSEWSGGEWSSK..',
      '..KSEGGGGGGESK..',
      '..KSGEESEEGGSK..',
      '..KSGGEEEEEGSK..',
      '..KSGGGGGGGGSK..',
      '...KSSSSSSSSK...',
      '...KGGGGGGGGK...',
      '....KKKKKKKK....',
      '................'
    ],

    // Exact Pixel-for-Pixel Windows 95 Start Flag (16x14 centered in 16x16)
    winflag: [
      '................',
      '.........KKKK...',
      '.......KKKKKKKK.',
      'K.....KKKrKKgKKK',
      'K.K.KKKKrrKKggKK',
      '..KKKKKKrrKKggKK',
      'r.....KKrKKKKgKK',
      'r.r.rrKKKKKKKKKK',
      '..rrrrKKKbKKyKKK',
      'b.....KKbbKKyyKK',
      'b.b.bbKKbbKKyyKK',
      '..bbbbKKbKKKKyKK',
      'K.....KKKKKKKKKK',
      'K.K.KKKKK....KKK',
      '..KKKKK........K',
      '................'
    ],

    // Start Menu: Programs Folder
    programs: [
      '................',
      '.KKKKK..........',
      'KYYYYYK.........',
      'KYYYYYYKKKKKK...',
      'KYYYYYYYYYYYYK..',
      'KYYYYKKKKKKKKKK.',
      'KYYYKNNNNNNNNNK.',
      'KYYYKWWWWWWWWWK.',
      'KYYYKWRRWWBBWWK.',
      'KYYYKWWWWWWWWWK.',
      'KYYYKWWGGWWYYWK.',
      'KOOOKWWWWWWWWWK.',
      '.KKKKKKKKKKKKKK.',
      '................',
      '................',
      '................'
    ],

    // Start Menu: Globe / Links
    globe: [
      '................',
      '.....KKKKKK.....',
      '...KKAAACAAKK...',
      '..KAAEEEAAAAAK..',
      '.KAAEEEEAAEEAAK.',
      '.KAEEEEEAAEEEAK.',
      '.KAEEEEAAAAEEAK.',
      '.KAAEEAAAAEEEAK.',
      '.KAAAAAEAAEEEAK.',
      '.KAAAAEEEAAAAAK.',
      '.KAAAEEEEAAAAAK.',
      '..KAAAEEAAAAAK..',
      '...KKAAAAAACK...',
      '.....KKKKKK.....',
      '................',
      '................'
    ],

    // Start Menu / Tray: Display Properties Monitor
    display: [
      '................',
      '..KKKKKKKKKKKK..',
      '.KLLLLLLLLLLLLK.',
      '.KLKKKKKKKKKKLK.',
      '.KLKTTTRRYYYKDK.',
      '.KLKTTTRRYYYKDK.',
      '.KLKTTTBBMMMKDK.',
      '.KLKTTTBBMMMKDK.',
      '.KLKKKKKKKKKKDK.',
      '.KSSSSSSSSSSSSK.',
      '..KKKKKKKKKKKK..',
      '.....KGGGGK.....',
      '...KKKKKKKKKK...',
      '..KSSSSSSSSSSK..',
      '..KKKKKKKKKKKK..',
      '................'
    ],

    // System Tray: Speaker On
    speaker: [
      '................',
      '........KK......',
      '.......KSK......',
      '......KSSK..K...',
      '..KKKKSSSK...K..',
      '..KSSSSSSK.K..K.',
      '..KSSSSSSK..K.K.',
      '..KSSSSSSK..K.K.',
      '..KSSSSSSK..K.K.',
      '..KSSSSSSK.K..K.',
      '..KKKKSSSK...K..',
      '......KSSK..K...',
      '.......KSK......',
      '........KK......',
      '................',
      '................'
    ],

    // System Tray: Speaker Muted
    'speaker-muted': [
      '................',
      '........KK......',
      '.......KSK......',
      '......KSSK......',
      '..KKKKSSSK......',
      '..KSSSSSSK.R..R.',
      '..KSSSSSSK..RR..',
      '..KSSSSSSK..RR..',
      '..KSSSSSSK.R..R.',
      '..KSSSSSSK......',
      '..KKKKSSSK......',
      '......KSSK......',
      '.......KSK......',
      '........KK......',
      '................',
      '................'
    ],

    // Shut Down Computer Icon
    shutdown: [
      '................',
      '..KKKKKKKKKKKK..',
      '.KLLLLLLLLLLLLK.',
      '.KLKKKKKKKKKKLK.',
      '.KLKNNNNNNNNKDK.',
      '.KLKNNNWWNNNKDK.',
      '.KLKNNWRRWNNKDK.',
      '.KLKNNNWWNNNKDK.',
      '.KLKNNNNNNNNKDK.',
      '.KLKKKKKKKKKKDK.',
      '.KSSSSSSSSSSSSK.',
      '..KKKKKKKKKKKK..',
      '...KRRRRRRRRK...',
      '..KRRYYYYYYRRK..',
      '..KKKKKKKKKKKK..',
      '................'
    ],

    // Info Dialog Icon (Blue Circle 'i')
    info: [
      '................',
      '.....KKKKKK.....',
      '...KKBBBBBBKK...',
      '..KBBBBWWBBBBK..',
      '.KBBBBBWWBBBBBK.',
      '.KBBBBBBBBBBBBK.',
      '.KBBBBWWWBBBBBK.',
      '.KBBBBBWWBBBBBK.',
      '.KBBBBBWWBBBBBK.',
      '.KBBBBBWWBBBBBK.',
      '.KBBBBWWWWBBBBK.',
      '.KBBBBBBBBBBBBK.',
      '..KBBBBBBBBBBK..',
      '...KKBBBBBBKK...',
      '.....KKKKKK.....',
      '................'
    ],

    // --- 16x16 Signature Link Button Pixel Icons ---

    // UC Berkeley IEOR (Blue & Gold Campanile / Shield)
    berkeley: [
      '................',
      '..KKKKKKKKKKKK..',
      '.KNNNNNNNNNNNNK.',
      '.KNNNYYYYYYNNNK.',
      '.KNNYNNNNNNYNNK.',
      '.KNNYNNNNNNYNNK.',
      '.KNNYNNNNNNYNNK.',
      '.KNNYNNNNNNYNNK.',
      '.KNNNYYYYYYNNNK.',
      '.KNNNNNNNNNNNNK.',
      '..KNNYYYYYYNNK..',
      '...KNNNNNNNNK...',
      '....KNNNNNNK....',
      '.....KKNNKK.....',
      '.......KK.......',
      '................'
    ],

    // Google Scholar (Blue Graduation Cap)
    scholar: [
      '................',
      '................',
      '......KKKK......',
      '....KKBBBBKK....',
      '..KKBBBBBBBBKK..',
      '.KBBBBBBBBBBBBK.',
      '..KKBBBBBBBBKKY.',
      '....KBBBBBBK..Y.',
      '....KNNNNNNK..Y.',
      '....KNNNNNNK..Y.',
      '....KNNNNNNK.YY.',
      '.....KKKKKK..YY.',
      '................',
      '................',
      '................',
      '................'
    ],

    // GitHub (Retro Pixel Terminal / Code Cat Badge)
    github: [
      '................',
      '....KKKKKKKK....',
      '..KKDDDDDDDDKK..',
      '.KDDKDDKKDDKDDK.',
      '.KDDWWDDDDWWDDK.',
      '.KDDWWWWWWWWDDK.',
      '.KDDWWKWWKWWDDK.',
      '.KDDWWWWWWWWDDK.',
      '.KDDDWWWWWWDDDK.',
      '.KDDDDWWWWDDDDK.',
      '.KDDDWWDDWWDDDK.',
      '..KDDWWDDWWDDK..',
      '...KKWWWWWWKK...',
      '.....KKKKKK.....',
      '................',
      '................'
    ],

    // Medium (Classic Black & White Serif M Badge)
    medium: [
      '................',
      '.KKKKKKKKKKKKKK.',
      '.KWWWWWWWWWWWWK.',
      '.KWWKKWWWWKKWWK.',
      '.KWWKKKWWKKKWWK.',
      '.KWWKKKKKKKWWWK.',
      '.KWWKKWKKWKKWWK.',
      '.KWWKKWWWWKKWWK.',
      '.KWWKKWWWWKKWWK.',
      '.KWWKKWWWWKKWWK.',
      '.KWWKKWWWWKKWWK.',
      '.KWWWWWWWWWWWWK.',
      '.KKKKKKKKKKKKKK.',
      '................',
      '................',
      '................'
    ],

    // Substack (Orange Bookmark Ribbon)
    substack: [
      '................',
      '..KKKKKKKKKKKK..',
      '..KFFFFFFFFFFK..',
      '..KKKKKKKKKKKK..',
      '..KWWWWWWWWWWK..',
      '..KKKKKKKKKKKK..',
      '..KFFFFFFFFFFK..',
      '..KKKKKKKKKKKK..',
      '..KFFFFFFFFFFK..',
      '..KFFFFFFFFFFK..',
      '..KFFFFKKFFFFK..',
      '..KFFFKKKKFFFK..',
      '..KFFKK..KKFFK..',
      '..KFK......KFK..',
      '..KK........KK..',
      '................'
    ],

    // LinkedIn (Navy Square with Pixel "in")
    linkedin: [
      '................',
      '.KKKKKKKKKKKKKK.',
      '.KNNNNNNNNNNNNK.',
      '.KNNWWNNNNNNNNK.',
      '.KNNNNNNNNNNNNK.',
      '.KNNWWNNWWWWNNK.',
      '.KNNWWNNWNNWNNK.',
      '.KNNWWNNWNNWNNK.',
      '.KNNWWNNWNNWNNK.',
      '.KNNWWNNWNNWNNK.',
      '.KNNWWNNWNNWNNK.',
      '.KNNNNNNNNNNNNK.',
      '.KKKKKKKKKKKKKK.',
      '................',
      '................',
      '................'
    ],

    // Email (Classic Win95 Yellow/White Envelope)
    mail: [
      '................',
      '................',
      '.KKKKKKKKKKKKKK.',
      '.KWWPPPPPPPPWWK.',
      '.KPKWWPPPPWWKPK.',
      '.KPPPKWWWWKPPPK.',
      '.KPPPPKWWKPPPPK.',
      '.KPPPKPKKPKPPPK.',
      '.KPPKPPPPPPKPPK.',
      '.KPKPPPPPPPPKPK.',
      '.KKPPPPPPPPPPKK.',
      '.KPPPPPPPPPPPPK.',
      '.KKKKKKKKKKKKKK.',
      '................',
      '................',
      '................'
    ],

    // PDF Document Miniature
    pdf: [
      '................',
      '..KKKKKKKKK.....',
      '..KWWWWWWWKK....',
      '..KWRRRRRWWK....',
      '..KWRWRWRWWKK...',
      '..KWRRRRRWWWK...',
      '..KWWWWWWWWWK...',
      '..KWKKKKKKWWK...',
      '..KWWWWWWWWWK...',
      '..KWKKKKKKWWK...',
      '..KWWWWWWWWWK...',
      '..KWKKKKWWWWK...',
      '..KWWWWWWWWWK...',
      '..KKKKKKKKKKK...',
      '................',
      '................'
    ],

    // Slides / Presentation Screen
    slides: [
      '................',
      '..KKKKKKKKKKKK..',
      '..KGGGGGGGGGGK..',
      '..KWWWWWWWWWWK..',
      '..KWWBBWWOOOWK..',
      '..KWBBBBWOOOWK..',
      '..KWWBBWWWWWWK..',
      '..KWWKKKKKKWWK..',
      '..KWWWWWWWWWWK..',
      '..KKKKKKKKKKKK..',
      '.......KK.......',
      '......K..K......',
      '.....K....K.....',
      '....K......K....',
      '................',
      '................'
    ],

    // External Paper / Hexagon / arXiv Link
    paper: [
      '................',
      '..KKKKKKKKK.....',
      '..KWWWWWWWKK....',
      '..KWWWWWWWKWK...',
      '..KWNNNNWWKKKK..',
      '..KWWWWWWWWWWK..',
      '..KWKKKKKKKKWK..',
      '..KWWWWWWWWWWK..',
      '..KWKKKKKKKKWK..',
      '..KWWWWWWWWWWK..',
      '..KWKKKKKWWWWK..',
      '..KWWWWWWWWWWK..',
      '..KKKKKKKKKKKK..',
      '................',
      '................',
      '................'
    ],

    // Classic Retro Games Folder / Arcade Joystick ("Games")
    games: [
      '................',
      '......KKKK......',
      '.....KRRRRK.....',
      '.....KRRWRK.....',
      '.....KRRRRK.....',
      '......KKKK......',
      '.......KK.......',
      '.......KK.......',
      '..KKKKKKKKKKKK..',
      '.KLLLLLLLLLLLLK.',
      '.KLSSKSSSSRRSSK.',
      '.KLSSKSSSSRRSSK.',
      '.KSSSSSSSSSSSSK.',
      '.KGGGGGGGGGGGGK.',
      '..KKKKKKKKKKKK..',
      '................'
    ],

    // Slay the CLI (Spire Sword & Flame Terminal)
    slay: [
      '................',
      '.KKKKKKKKKKKKKK.',
      '.KDDDDDDDDDDDDK.',
      '.KDDWWWWDDYYDDK.',
      '.KDDWCCWDDYFFDK.',
      '.KDDWWWWDFRRFDK.',
      '.KDDDDWWDFYYFDK.',
      '.KDDWWWWDDFFDDK.',
      '.KDDWDDDDDDDDDK.',
      '.KDDWWWWDDKKDDK.',
      '.KDDDDDDDKWWKDK.',
      '.KDDDDDDKWWWWKK.',
      '.KDDDDDDDKKKKDK.',
      '.KDDDDDDDDDDDDK.',
      '.KKKKKKKKKKKKKK.',
      '................'
    ],

    // Snake 96 (Pixel Green Snake + Red Apple)
    snake: [
      '................',
      '.KKKKKKKKKKKKKK.',
      '.KDDDDDDDDDDDDK.',
      '.KDDKKKKKDDDDDK.',
      '.KDKMMMMMKDDDDK.',
      '.KDKMWKMMKDDDDK.',
      '.KDDKKKKMKDDDDK.',
      '.KDDDDDKMKDRRDK.',
      '.KDDDDDKMKDRRDK.',
      '.KDDKKKKMKDDDDK.',
      '.KDKMMMMMKDDDDK.',
      '.KDKMKKKKDDDDDK.',
      '.KDDKDDDDDDDDDK.',
      '.KDDDDDDDDDDDDK.',
      '.KKKKKKKKKKKKKK.',
      '................'
    ],

    // Minesweeper 96 (Classic Win95 Naval Mine)
    minesweeper: [
      '................',
      '.......KK.......',
      '.......KK.......',
      '...K..KKKK..K...',
      '....KKKKKKKK....',
      '...KKWWKKKKKK...',
      '..KKWWKKKKKKKK..',
      '.KKKKKKKRRKKKKK.',
      '.KKKKKKKRRKKKKK.',
      '..KKKKKKKKKKKK..',
      '...KKKKKKKKKK...',
      '....KKKKKKKK....',
      '...K..KKKK..K...',
      '.......KK.......',
      '.......KK.......',
      '................'
    ],

    // Classic Win95/96 Media Player (Filmstrip + Musical Note)
    mediaplayer: [
      '................',
      '.KKKKKKKKKKKKKK.',
      '.KWWKKKKKKKKWWK.',
      '.KDDKTTTTTTKDDK.',
      '.KWWKTCCNNTKWWK.',
      '.KDDKTCNNNTKDDK.',
      '.KWWKTCCNNTKWWK.',
      '.KDDKTWWNNTKDDK.',
      '.KWWKTWNNNTKWWK.',
      '.KDDKTNNNNTKDDK.',
      '.KWWKTNNWWTKWWK.',
      '.KDDKTTTTTTKDDK.',
      '.KWWKKKKKKKKWWK.',
      '.KKKKKKKKKKKKKK.',
      '....KYYYYYYK....',
      '....KKKKKKKK....'
    ]
  };

  // Classic Win95 small white shortcut arrow overlay for bottom-left of 32x32 desktop icons
  var SHORTCUT_OVERLAY =
    '<rect x="0" y="10" width="6" height="6" fill="#ffffff"/>' +
    '<rect x="0" y="10" width="6" height="1" fill="#808080"/>' +
    '<rect x="0" y="10" width="1" height="6" fill="#808080"/>' +
    '<rect x="5" y="10" width="1" height="6" fill="#000000"/>' +
    '<rect x="0" y="15" width="6" height="1" fill="#000000"/>' +
    '<rect x="2" y="11" width="3" height="1" fill="#000000"/>' +
    '<rect x="3" y="12" width="2" height="1" fill="#000000"/>' +
    '<rect x="4" y="13" width="1" height="1" fill="#000000"/>' +
    '<rect x="2" y="13" width="1" height="1" fill="#000000"/>' +
    '<rect x="1" y="14" width="1" height="1" fill="#000000"/>';

  function buildRects(rows) {
    var out = [];
    for (var y = 0; y < rows.length; y++) {
      var row = rows[y];
      var x = 0;
      while (x < row.length) {
        var ch = row.charAt(x);
        var color = PALETTE[ch];
        if (!color) {
          x++;
          continue;
        }
        var run = 1;
        while (x + run < row.length && row.charAt(x + run) === ch) {
          run++;
        }
        out.push('<rect x="' + x + '" y="' + y + '" width="' + run + '" height="1" fill="' + color + '"/>');
        x += run;
      }
    }
    return out.join('');
  }

  var cache = {};

  function getIconSvg(name, size, options) {
    var iconName = ICONS[name] ? name : 'home';
    var px = size || 16;
    var shortcut = options && options.shortcut ? true : false;
    var key = iconName + ':' + px + ':' + (shortcut ? '1' : '0');
    if (cache[key]) return cache[key];

    var rects = buildRects(ICONS[iconName]);
    var overlay = shortcut ? SHORTCUT_OVERLAY : '';
    var svg =
      '<svg class="w95-px-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" ' +
      'width="' + px + '" height="' + px + '" shape-rendering="crispEdges" aria-hidden="true">' +
      rects + overlay + '</svg>';
    cache[key] = svg;
    return svg;
  }

  function hydrateIcons(root) {
    var container = root || document;
    var nodes = container.querySelectorAll('[data-w95-icon]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var name = el.getAttribute('data-w95-icon');
      var size = parseInt(el.getAttribute('data-w95-size') || '16', 10);
      var shortcut = el.getAttribute('data-w95-shortcut') === 'true';
      el.innerHTML = getIconSvg(name, size, { shortcut: shortcut });
    }
  }

  function setFavicon(name) {
    var svg = getIconSvg(name || 'home', 32);
    var encoded = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    var link = document.querySelector('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = 'image/svg+xml';
    link.href = encoded;
  }

  global.Win95Icons = {
    getSvg: getIconSvg,
    hydrate: hydrateIcons,
    setFavicon: setFavicon,
    names: Object.keys(ICONS)
  };
})(window);
