import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

interface TrogloditaAnimatedProps {
  mode?: 'waveAndJump' | 'walk';
  isTalking?: boolean;
  walkSpeed?: number;
  talkSpeed?: number;
}

export const TrogloditaAnimated: React.FC<TrogloditaAnimatedProps> = ({
  mode = 'waveAndJump',
  isTalking = true,
  walkSpeed = 1.6,
  talkSpeed = 4.5,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;

  const walkPhase = t * walkSpeed * Math.PI * 2;
  let legLeftHip = mode === 'walk' ? Math.sin(walkPhase) * 16 : 0;
  let legRightHip = mode === 'walk' ? Math.sin(walkPhase + Math.PI) * 16 : 0;
  // Rodillas se flexionan en la fase de impulso/avance al caminar
  let legLeftKnee = mode === 'walk' ? Math.max(0, -Math.cos(walkPhase)) * 26 : 0;
  let legRightKnee = mode === 'walk' ? -Math.max(0, -Math.cos(walkPhase + Math.PI)) * 26 : 0;

  let armLeftAngle = mode === 'walk' ? Math.sin(walkPhase + Math.PI) * 5 : 0;
  let armRightShoulder = mode === 'walk' ? Math.sin(walkPhase) * 12 : 0;
  let armRightElbow = mode === 'walk' ? -Math.max(0, Math.sin(walkPhase)) * 18 : 0;

  let bodyY = mode === 'walk' ? Math.abs(Math.sin(walkPhase)) * -12 : 0;
  let headNod = isTalking ? Math.sin(t * talkSpeed * 1.3) * 2.2 : 0;
  let scaleX = 1;
  let scaleY = 1;
  let shadowScale = mode === 'walk' ? 1 - Math.abs(Math.sin(walkPhase)) * 0.08 : 1;
  let shadowOpacity = 1;

  if (mode === 'waveAndJump') {
    // 1) Saludo natural con hombro + codo (frames 0..74)
    const raiseShoulder = interpolate(frame, [0, 14, 60, 74], [0, -78, -78, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    });
    const raiseElbow = interpolate(frame, [0, 14, 60, 74], [0, -48, -48, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    });
    const waveElbowOsc =
      frame >= 14 && frame <= 62
        ? Math.sin(((frame - 14) / fps) * Math.PI * 4.5) * 22
        : 0;

    // 2) Anticipación / flexión de rodillas (frames 68..84)
    const crouch = interpolate(frame, [68, 78, 84], [0, 1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

    // 3) Salto parabólico (frames 80..114)
    const jumpProgress = interpolate(frame, [80, 114], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const jumpArc =
      frame >= 80 && frame <= 114 ? 4 * jumpProgress * (1 - jumpProgress) : 0;

    // 4) Aterrizaje con flexión de rodillas + spring (frames 114..136)
    const landSpring = spring({
      frame: Math.max(0, frame - 114),
      fps,
      config: {damping: 9, stiffness: 220, mass: 0.7},
    });
    const landSquash =
      frame >= 114 && frame <= 136 ? Math.sin(landSpring * Math.PI) * 0.1 : 0;
    const landKnee =
      frame >= 114 && frame <= 136 ? Math.sin(landSpring * Math.PI) * 0.75 : 0;

    bodyY = crouch * 34 - jumpArc * 145 + landKnee * 18;
    const stretchJump = jumpArc * 0.07;
    scaleY = 1 - crouch * 0.05 + stretchJump - landSquash * 0.6;
    scaleX = 1 + crouch * 0.04 - stretchJump * 0.5 + landSquash * 0.5;

    const jumpArmRight = interpolate(frame, [74, 86, 110, 126], [0, -95, -95, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const jumpArmLeft = interpolate(frame, [74, 86, 110, 126], [0, 32, 32, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    armRightShoulder = raiseShoulder + jumpArmRight - crouch * 10;
    armRightElbow = raiseElbow + waveElbowOsc - jumpArc * 20;
    armLeftAngle = jumpArmLeft + crouch * 12;

    // Caderas y rodillas articuladas en flexión + salto + aterrizaje
    legLeftHip = crouch * -14 - jumpArc * 10 - landKnee * 10;
    legLeftKnee = crouch * 26 + jumpArc * 28 + landKnee * 20;
    legRightHip = crouch * 14 + jumpArc * 10 + landKnee * 10;
    legRightKnee = -crouch * 26 - jumpArc * 28 - landKnee * 20;

    const waveHeadTilt = interpolate(frame, [0, 14, 60, 72], [0, -6, -6, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    headNod =
      waveHeadTilt +
      (isTalking && frame < 70 ? Math.sin(t * talkSpeed * 1.3) * 2.2 : 0) -
      jumpArc * 5;

    shadowScale = 1 + crouch * 0.06 - jumpArc * 0.45;
    shadowOpacity = 1 - jumpArc * 0.55;
  }

  const talkActive = isTalking && (mode === 'walk' || frame < 72);
  const talkWave = talkActive ? Math.sin(t * talkSpeed * Math.PI * 2) : -1;
  const isMouthOpen = talkActive && talkWave > 0;
  const mouthOpenScaleY = isMouthOpen ? 0.78 + talkWave * 0.42 : 1;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 896 1200"
      width={896}
      height={1200}
      style={{overflow: 'visible'}}
    >
      <defs>
    <style>{`
      .ol { stroke: #221510; stroke-width: 3.6; stroke-linecap: round; stroke-linejoin: round; }
      .ol-m { stroke: #221510; stroke-width: 2.3; stroke-linecap: round; stroke-linejoin: round; }
      .ol-s { stroke: #221510; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
      .hair-line { stroke: #26160F; stroke-width: 2.0; stroke-linecap: round; fill: none; opacity: 0.78; }
      .hair-hi { stroke: #6D4732; stroke-width: 2.4; stroke-linecap: round; fill: none; opacity: 0.65; }
      .fold { stroke: #221510; stroke-width: 1.7; stroke-linecap: round; fill: none; opacity: 0.55; }
    `}</style>
    <radialGradient id="shadowGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#3B2D23" stopOpacity="0.34" />
      <stop offset="65%" stopColor="#3B2D23" stopOpacity="0.16" />
      <stop offset="100%" stopColor="#3B2D23" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="skinGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#E79E7C" />
      <stop offset="65%" stopColor="#D98B68" />
      <stop offset="100%" stopColor="#C27050" />
    </linearGradient>
    <linearGradient id="jacketGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#878D54" />
      <stop offset="55%" stopColor="#737846" />
      <stop offset="100%" stopColor="#585D35" />
    </linearGradient>
    <linearGradient id="denimGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#425975" />
      <stop offset="60%" stopColor="#354961" />
      <stop offset="100%" stopColor="#253447" />
    </linearGradient>
  </defs>
      <ellipse
        id="ground-shadow"
        cx="450"
        cy="1132"
        rx={315 * shadowScale}
        ry={38 * shadowScale}
        fill="url(#shadowGrad)"
        opacity={shadowOpacity}
      />
      <g transform={`translate(450, ${1132 + bodyY}) scale(${scaleX}, ${scaleY}) translate(-450, -1132)`}>


  
  <g id="leg-left-upper" transform={`rotate(${legLeftHip}, 375, 680)`}>
    
    <path className="ol" fill="url(#denimGrad)" d="M302,658 C356,664 412,670 462,672 C448,742 436,798 428,856 C400,866 340,866 298,854 C290,790 292,720 302,658 Z" />
    <path fill="#243345" d="M402,674 L460,674 C446,742 434,798 426,854 L388,856 C400,796 406,736 402,674 Z" opacity="0.65" />
    <path className="fold" d="M322,742 C348,758 376,758 398,748 M316,812 C346,826 382,824 412,810" />
    
    <path className="ol-m" fill="#2E4056" d="M294,742 C302,744 308,745 310,746 L306,812 C296,810 288,808 282,806 C284,782 288,760 294,742 Z" />
    <path className="ol-m" fill="#3E546E" d="M292,742 L314,748 L312,764 L288,758 Z" />

    
    <g id="leg-left-lower" transform={`rotate(${legLeftKnee}, 368, 845)`}>
      
      <path className="ol" fill="url(#denimGrad)" d="M300,836 C342,846 394,846 426,838 C436,874 432,908 416,936 L414,964 L322,964 L320,932 C304,906 296,872 300,836 Z" />
      <path fill="#243345" d="M388,842 L424,840 C434,874 428,906 414,936 L412,962 L386,962 C398,920 400,880 388,842 Z" opacity="0.6" />
      <path className="fold" d="M318,864 C348,878 386,876 412,860 M324,898 C356,914 388,912 408,896 M322,928 C358,938 390,938 412,926" />
      
      <path className="ol" fill="#293A4E" d="M320,956 L416,956 L412,988 C382,994 352,994 324,988 Z" />
      <path className="ol-s" d="M338,958 L338,988 M356,958 L356,989 M374,958 L374,989 M392,958 L392,988" />
      
      <path className="ol" fill="#E8D6BE" d="M336,988 L402,988 L402,1034 L336,1034 Z" />
      <path className="ol-s" d="M352,990 L352,1022 M368,990 L368,1022 M384,990 L384,1022" />
      
      <g id="shoe-left">
        <path className="ol" fill="#F7F2E8" d="M336,1020 C338,1004 388,1002 406,1020 L424,1062 C432,1082 426,1104 402,1114 L252,1124 C232,1124 228,1100 244,1084 C264,1064 316,1046 336,1020 Z" />
        <path className="ol-m" fill="#E3661E" d="M316,1012 C332,1000 356,1004 360,1022 L338,1034 L314,1026 Z" />
        <path className="ol-s" fill="#233C58" d="M314,1026 L338,1034 L332,1044 L310,1036 Z" />
        <path className="ol-m" fill="#E3661E" d="M254,1082 C282,1072 316,1074 334,1088 L320,1112 L248,1106 Z" />
        <path className="ol-m" fill="#E3661E" d="M388,1046 L418,1024 L424,1064 L388,1086 Z" />
        <path className="ol-m" fill="#233C58" d="M336,1066 L384,1054 L380,1086 L326,1098 Z" />
        <path className="ol" fill="#F7F2E8" d="M232,1106 C268,1114 318,1114 348,1104 C374,1096 404,1084 426,1072 L430,1094 C404,1112 366,1128 320,1136 C276,1142 240,1134 230,1122 Z" />
        <path className="ol-m" fill="#233C58" d="M230,1118 C264,1130 308,1132 340,1124 L338,1136 C294,1144 246,1138 232,1128 Z" />
        <path className="ol-m" fill="#E3661E" d="M340,1124 C360,1118 376,1112 388,1106 L388,1118 C374,1126 356,1132 338,1136 Z" />
        <path className="ol-m" fill="#233C58" d="M388,1106 C406,1098 420,1090 430,1084 L430,1098 C418,1106 402,1114 388,1118 Z" />
        <g stroke="#221510" strokeWidth="1.8" fill="#FFFFFF">
          <rect x="298" y="1038" width="28" height="6" rx="3" transform="rotate(14 312 1041)" />
          <rect x="290" y="1048" width="28" height="6" rx="3" transform="rotate(14 304 1051)" />
          <rect x="282" y="1058" width="28" height="6" rx="3" transform="rotate(14 296 1061)" />
          <rect x="274" y="1068" width="26" height="6" rx="3" transform="rotate(14 287 1071)" />
        </g>
      </g>
    </g>
  </g>

  
  <g id="leg-right-upper" transform={`rotate(${legRightHip}, 535, 680)`}>
    
    <path className="ol" fill="url(#denimGrad)" d="M448,672 C500,668 552,664 602,658 C614,718 618,784 614,852 C578,864 526,862 496,848 C480,790 462,730 448,672 Z" />
    <path fill="#243345" d="M450,674 L506,674 C520,736 532,794 538,850 L496,846 C480,788 464,730 450,674 Z" opacity="0.65" />
    <path className="fold" d="M518,742 C548,754 574,752 594,740 M518,814 C550,828 584,824 608,810" />
    
    <path className="ol-m" fill="#2E4056" d="M550,746 L614,740 L622,856 L562,864 L554,810 Z" />
    <path className="ol-m" fill="#3E546E" d="M548,746 L616,740 L618,766 L552,772 Z" />

    
    <g id="leg-right-lower" transform={`rotate(${legRightKnee}, 565, 845)`}>
      
      <path className="ol" fill="url(#denimGrad)" d="M498,836 C534,848 582,848 614,838 C634,876 644,912 632,944 L616,964 L526,964 L522,934 C506,906 498,872 498,836 Z" />
      <path fill="#243345" d="M500,838 L538,844 L548,962 L526,962 L522,934 C506,906 498,872 500,838 Z" opacity="0.6" />
      <path className="fold" d="M524,868 C560,880 594,876 616,860 M526,896 C566,912 602,910 624,894 M526,928 C566,938 598,938 622,928" />
      
      <path className="ol" fill="#293A4E" d="M524,956 L618,956 L614,988 C584,994 556,994 528,988 Z" />
      <path className="ol-s" d="M544,958 L544,988 M562,958 L562,989 M580,958 L580,989 M598,958 L598,988" />
      
      <path className="ol" fill="#E8D6BE" d="M540,988 L606,988 L606,1034 L540,1034 Z" />
      <path className="ol-s" d="M556,990 L556,1022 M572,990 L572,1022 M588,990 L588,1022" />
      
      <g id="shoe-right">
        <path className="ol" fill="#F7F2E8" d="M542,1028 C544,1006 602,1006 614,1026 L652,1084 C668,1104 666,1132 642,1144 L568,1148 C544,1144 536,1124 538,1096 Z" />
        <path className="ol-m" fill="#E3661E" d="M566,1012 L598,1012 L600,1036 L568,1036 Z" />
        <path className="ol-s" fill="#233C58" d="M568,1036 L600,1036 L600,1046 L568,1046 Z" />
        <path className="ol-m" fill="#E3661E" d="M544,1046 L568,1066 L566,1100 L542,1088 Z" />
        <path className="ol-m" fill="#E3661E" d="M582,1090 C606,1086 634,1090 652,1104 L646,1124 L578,1118 Z" />
        <path className="ol-m" fill="#233C58" d="M566,1082 L584,1092 L580,1118 L562,1106 Z" />
        <path className="ol" fill="#F7F2E8" d="M538,1098 C552,1118 584,1132 622,1134 C644,1134 662,1124 668,1112 L668,1138 C658,1154 630,1164 596,1162 C562,1160 540,1140 538,1118 Z" />
        <path className="ol-m" fill="#233C58" d="M568,1148 C596,1154 632,1154 664,1138 L662,1148 C630,1164 592,1164 568,1156 Z" />
        <g stroke="#221510" strokeWidth="1.8" fill="#FFFFFF">
          <rect x="572" y="1050" width="38" height="6" rx="3" />
          <rect x="574" y="1060" width="40" height="6" rx="3" />
          <rect x="576" y="1070" width="42" height="6" rx="3" />
          <rect x="578" y="1080" width="40" height="6" rx="3" />
        </g>
      </g>
    </g>
  </g>

  
  <g id="torso">
    <path className="ol" fill="url(#denimGrad)" d="M304,638 L602,638 L606,696 C528,722 372,722 298,696 Z" />
    <path className="ol-m" d="M438,654 L438,712 M438,684 C450,684 458,678 462,670" fill="none" />

    
    <path className="ol" fill="#F4E9D6" d="M356,282 C406,304 468,304 514,282 L522,650 C464,668 398,668 342,650 Z" />
    <path fill="#E1D2BA" d="M356,284 C394,300 448,302 508,286 L508,320 C448,334 396,332 356,316 Z" />
    <path className="fold" d="M362,598 C408,610 456,612 498,604 M356,626 C406,640 458,642 502,632 M352,644 C404,658 458,660 504,648" />

    
    <g id="mammoth-print">
      <path className="ol-m" fill="#B9541C" d="M402,388 C422,366 462,364 482,386 C496,400 498,424 494,442 L486,442 L486,466 L466,466 L466,440 L452,440 L452,466 L434,466 L434,440 L424,440 L424,466 L412,466 L412,422 C404,424 398,438 402,452 L390,450 C384,428 388,402 402,388 Z" />
      <path fill="#8D3B10" d="M452,376 C474,382 488,402 488,438 L468,438 L468,410 L446,410 Z" opacity="0.55" />
      <path className="ol-m" fill="#F8F3E8" d="M416,414 C394,432 374,420 382,396 C382,412 396,422 418,404 Z" />
      <circle cx="416" cy="396" r="3" fill="#221510" />
    </g>

    
    <path className="ol" fill="url(#jacketGrad)" d="M382,248 C328,274 282,304 268,354 L288,654 L346,664 L382,286 Z" />
    <path fill="#888E56" d="M380,252 C336,274 298,300 282,340 L298,348 C314,312 344,286 380,268 Z" opacity="0.45" />
    <path className="fold" d="M294,474 C314,484 334,486 350,484 M294,548 C314,558 334,562 348,560" />

    
    <path className="ol" fill="url(#jacketGrad)" d="M522,248 C584,274 636,304 652,354 L624,656 L504,672 L494,344 L522,286 Z" />
    <path fill="#888E56" d="M524,252 C576,274 618,300 636,340 L620,348 C602,312 564,286 524,268 Z" opacity="0.45" />
    <path className="fold" d="M518,476 C546,490 576,492 598,488 M516,544 C546,558 580,560 606,554" />

    
    <path className="ol" fill="#4B4F30" d="M380,238 C362,256 360,282 374,302 L386,282 C378,266 382,252 388,244 Z" />
    <path className="ol" fill="#4B4F30" d="M526,238 C544,256 544,286 522,308 L512,286 C526,268 526,252 518,244 Z" />
    <path className="ol-s" d="M372,262 L384,266 M370,278 L382,280 M534,262 L522,266 M532,278 L520,282" />

    
    <path className="ol" fill="#4B4F30" d="M286,626 L348,636 L346,672 L286,662 Z" />
    <path className="ol" fill="#4B4F30" d="M504,642 L624,622 L622,658 L504,676 Z" />
    <path className="ol-s" d="M302,630 L300,664 M318,632 L316,666 M334,634 L332,668" />
    <path className="ol-s" d="M522,640 L522,672 M542,636 L542,669 M562,633 L562,666 M582,630 L582,663 M602,626 L602,660" />

    
    <path className="ol-m" fill="#D96218" d="M374,284 L384,286 L350,672 L340,670 Z" />
    <path className="ol-m" fill="#D96218" d="M514,286 L524,284 L506,674 L496,674 Z" />
    <path className="ol-m" fill="#D96218" d="M498,668 L508,668 L512,698 L500,700 Z" />
    <path className="ol-m" fill="#D96218" d="M546,518 L560,512 L594,586 L580,592 Z" />
  </g>

  
  <g id="arm-left" transform={`rotate(${armLeftAngle}, 285, 335)`}>
    <path className="ol" fill="url(#jacketGrad)" d="M284,298 C224,330 186,406 168,488 C156,544 176,608 238,612 L274,606 L284,484 C264,474 268,428 292,388 Z" />
    <path fill="#585D35" d="M170,510 C174,568 206,602 268,604 L276,558 C234,558 200,536 184,496 Z" opacity="0.7" />
    <path className="fold" d="M204,412 C226,422 248,424 268,420 M184,462 C210,474 238,476 264,466 M174,504 C198,514 224,514 244,504" />
    <path className="ol" fill="#4B4F30" d="M208,478 C236,464 274,472 288,504 L274,598 C236,604 198,582 192,534 C188,506 196,486 208,478 Z" />
    <path className="ol-s" d="M214,488 C206,518 212,554 228,582 M230,482 C224,514 230,552 246,584 M246,480 C242,512 248,550 264,584" />
    <path className="ol" fill="url(#skinGrad)" d="M242,482 C266,472 296,474 324,482 L314,578 C274,588 228,576 218,542 C210,514 220,492 242,482 Z" />
    <path className="ol-s" fill="none" d="M234,506 L252,498 M248,522 L268,512 M242,542 L264,532 M262,554 L282,546 M266,492 L284,486 M278,510 L296,504" />
    <g id="iced-coffee">
      <path className="ol-m" fill="#2F7D32" d="M368,382 L380,384 L366,446 L354,444 Z" />
      <path className="ol" fill="#633A20" d="M318,452 L404,452 L392,580 C372,588 350,588 330,580 Z" />
      <path fill="#E8D7C3" d="M322,456 L400,456 L398,482 C376,490 344,488 324,480 Z" />
      <rect x="334" y="460" width="16" height="14" rx="3" fill="#FFFDF8" opacity="0.7" />
      <rect x="364" y="464" width="18" height="14" rx="3" fill="#FFFDF8" opacity="0.7" />
      <circle className="ol-m" fill="#2F7D32" cx="362" cy="516" r="20" />
      <circle cx="362" cy="516" r="11" fill="#F4E9D6" />
      <circle cx="362" cy="516" r="5.5" fill="#633A20" />
      <path className="ol-m" fill="#F4F6F8" d="M314,442 C342,432 380,432 408,442 L408,452 L314,452 Z" />
      <path className="ol-s" fill="#E1E6EB" d="M314,450 L408,450 L406,458 L316,458 Z" />
    </g>
    <g id="hand-left">
      <path className="ol" fill="url(#skinGrad)" d="M292,482 C314,468 344,468 362,476 C368,484 364,496 346,496 L312,494 Z" />
      <path className="ol" fill="url(#skinGrad)" d="M306,496 C328,492 356,494 364,504 C366,514 352,520 332,518 L306,514 Z" />
      <path className="ol" fill="url(#skinGrad)" d="M308,518 C332,516 360,518 364,528 C364,538 348,542 328,540 L306,536 Z" />
      <path className="ol" fill="url(#skinGrad)" d="M308,538 C330,538 356,540 358,550 C358,558 342,562 324,560 L306,554 Z" />
      <path className="ol" fill="url(#skinGrad)" d="M306,556 C326,556 348,558 350,566 C350,574 334,578 318,574 L302,568 Z" />
    </g>
  </g>

  
  <g id="arm-right-upper" transform={`rotate(${armRightShoulder}, 625, 335)`}>
    
    <path className="ol" fill="url(#jacketGrad)" d="M620,296 C684,330 728,408 742,494 C710,514 662,514 624,494 C616,454 604,416 592,386 Z" />
    
    <path className="ol-m" fill="#686D3E" d="M652,374 L700,362 L724,448 L674,462 Z" />
    <path className="ol-m" fill="#D96218" d="M650,376 L662,373 L686,458 L674,462 Z" />
    <line className="ol-s" x1="664" y1="398" x2="706" y2="386" />

    
    <g id="arm-right-lower" transform={`rotate(${armRightElbow}, 690, 495)`}>
      <path className="ol" fill="url(#jacketGrad)" d="M624,484 C664,498 708,498 742,486 L754,534 C754,552 746,568 732,576 L628,576 C626,544 624,512 624,484 Z" />
      <path fill="#585D35" d="M624,516 L746,510 L740,564 L628,572 Z" opacity="0.7" />
      <path className="fold" d="M642,494 C676,502 710,500 740,488 M642,528 C676,538 712,536 744,524" />
      <path className="ol" fill="#4B4F30" d="M628,552 C664,544 708,546 738,558 L734,600 C704,586 664,584 632,592 Z" />
      <path className="ol-s" d="M648,552 L650,588 M668,550 L670,586 M688,550 L690,588 M708,552 L710,592" />
      <path className="ol" fill="url(#skinGrad)" d="M638,588 C668,580 704,584 728,596 L712,668 L644,658 Z" />
      <path className="ol-s" fill="none" d="M652,606 L678,610 M660,624 L688,628 M674,642 L704,646 M682,602 L710,608" />
      <g id="smartphone" transform="translate(580, 720) rotate(-14)">
        <rect className="ol" x="0" y="0" width="46" height="78" rx="10" fill="#233242" />
        <rect className="ol-s" x="5" y="6" width="36" height="66" rx="5" fill="#9CD7DB" />
        <polygon fill="#FFFFFF" opacity="0.55" points="10,10 26,10 12,56 8,44" />
      </g>
      <g id="smartwatch">
        <path className="ol-m" fill="#2A2D34" d="M642,650 L720,664 L716,688 L638,674 Z" />
        <rect className="ol" x="674" y="646" width="44" height="48" rx="11" fill="#181A1F" />
        <rect x="681" y="653" width="30" height="34" rx="6" fill="#2C3340" stroke="#98A2B3" strokeWidth="1.5" />
      </g>
      <g id="hand-right">
        <path className="ol" fill="url(#skinGrad)" d="M636,672 C664,672 706,684 712,718 C716,748 696,784 662,794 C638,800 622,786 632,762 C642,740 644,724 636,708 C624,712 606,720 598,714 C594,704 614,686 636,672 Z" />
        <path className="ol-m" fill="none" d="M658,744 L646,790 M678,746 L664,792 M696,742 L684,784" />
      </g>
    </g>
  </g>

  
  <g id="head" transform={`rotate(${headNod}, 455, 275)`}>
    <path className="ol" fill="url(#skinGrad)" d="M388,240 L516,240 L516,294 C478,332 424,332 384,294 Z" />
    <path fill="#B86446" d="M440,256 L514,244 L514,292 C494,316 462,324 440,320 Z" opacity="0.55" />

    
    <path className="ol" fill="#432A1E" d="M366,248 C350,248 338,244 334,238 C340,228 346,222 350,218 C336,216 328,212 326,206 C334,198 342,194 348,190 C332,186 322,180 322,174 C334,168 342,164 350,162 C330,156 320,148 322,140 C336,136 346,134 354,132 C340,120 338,108 344,102 C358,100 368,100 378,102 C360,88 354,76 360,70 C376,72 390,76 400,80 C388,66 388,56 394,54 C404,58 412,64 418,70 C414,52 418,40 426,40 C434,48 440,58 444,66 C446,46 454,36 462,38 C468,46 472,54 474,60 C488,42 504,34 514,38 C504,48 498,56 494,62 C518,54 538,52 544,58 C530,66 520,72 514,76 C532,74 546,76 550,82 C540,88 532,94 526,98 C548,98 564,102 566,108 C552,114 542,118 536,120 C550,126 558,132 558,138 C546,142 538,144 534,146 C552,150 564,154 566,160 C550,166 540,170 534,174 C548,180 556,186 556,192 C544,196 536,198 532,200 C548,208 556,214 556,220 C542,224 534,226 530,226 C540,234 544,240 542,244 C532,246 526,244 522,242 Z" />
    
    <path className="hair-hi" d="M376,104 C404,84 438,80 468,86 M476,72 C502,62 528,64 544,74" />
    <path className="hair-line" d="M362,148 C374,140 386,142 396,148 M524,144 C536,144 546,148 552,156" />

    
    <path className="ol" fill="url(#skinGrad)" d="M366,174 C362,154 388,152 396,174 L394,206 C382,216 368,204 366,174 Z" />
    <path className="ol-m" fill="#F5F7FA" d="M376,174 C384,172 388,178 386,188 L384,210 L376,208 L374,184 Z" />
    <path className="ol" fill="url(#skinGrad)" d="M518,164 C528,154 538,168 532,192 L518,196 Z" />
    <path className="ol-m" fill="#F5F7FA" d="M522,170 C528,170 530,176 528,186 L528,204 L522,204 L520,180 Z" />

    
    <path className="ol" fill="url(#skinGrad)" d="M396,120 C412,92 496,92 512,118 L522,188 C520,224 494,252 462,254 C426,254 396,226 394,188 Z" />
    <path fill="#C27456" d="M398,136 C418,122 448,120 468,128 C488,120 508,122 514,134 L512,118 C496,94 412,94 398,120 Z" opacity="0.55" />

    
    <path className="ol" fill="#432A1E" d="M394,126 C406,86 504,84 516,126 C500,112 482,102 462,114 C442,100 416,108 394,126 Z" />

    
    <path className="ol-m" fill="#1B120E" d="M406,144 C422,126 446,132 464,136 C480,128 498,118 514,130 C518,138 514,144 504,142 C486,138 474,148 462,148 C448,148 424,146 410,152 C404,154 402,148 406,144 Z" />

    
    <ellipse className="ol-m" cx="438" cy="160" rx="14" ry="10" fill="#FFFFFF" />
    <circle cx="443" cy="160" r="6" fill="#3A1F12" />
    <circle cx="444" cy="160" r="3.2" fill="#120A07" />
    <circle cx="445.5" cy="157.5" r="2" fill="#FFFFFF" />

    <ellipse className="ol-m" cx="494" cy="157" rx="12" ry="9" fill="#FFFFFF" />
    <circle cx="498" cy="157" r="5.5" fill="#3A1F12" />
    <circle cx="499" cy="157" r="3" fill="#120A07" />
    <circle cx="500.5" cy="154.5" r="1.8" fill="#FFFFFF" />
    <path className="ol-s" fill="none" d="M424,172 C434,175 442,174 450,170 M484,168 C492,171 498,170 504,166" />

    
    <path className="ol-m" fill="#D48462" d="M466,154 C456,166 448,178 460,186 C472,192 492,190 496,178 C498,168 488,160 480,154" />
    <path fill="#BA6B4C" d="M456,178 C464,188 486,188 494,178 C484,182 466,182 456,178 Z" />

    
    <path className="ol" fill="#432A1E" d="M392,172 C402,190 416,196 432,192 C450,186 476,186 496,190 C508,192 518,186 522,172 C532,206 528,248 504,274 C484,296 442,298 416,278 C392,258 382,214 392,172 Z" />
    <path className="hair-line" d="M404,218 C406,234 408,248 412,262 M424,234 C425,250 426,264 428,278 M446,238 C446,254 447,270 448,286 M468,238 C468,254 469,270 470,286 M490,234 C490,250 489,264 488,278 M508,214 C506,230 505,244 504,258" />
    <path className="ol-s" fill="#D98E6C" d="M422,196 C446,194 484,194 504,196 C504,224 484,238 464,238 C442,238 422,224 422,196 Z" />
    <path className="ol-m" fill="#352016" d="M406,204 C424,186 448,188 464,194 C480,188 502,184 514,200 C500,206 480,206 464,202 C448,208 422,208 406,204 Z" />

    
    <g id="mouth">
      {isMouthOpen ? (
        <g transform={`translate(464, 206) scale(1, ${mouthOpenScaleY}) translate(-464, -206)`}>
          <path className="ol-m" fill="#4A1216" d="M426,202 C450,206 478,206 502,200 C498,232 434,236 426,202 Z" />
          <path fill="#FFFFFF" d="M430,203 L498,202 L495,210 L433,210 Z" />
          <ellipse cx="464" cy="222" rx="18" ry="6" fill="#E06D75" />
        </g>
      ) : (
        <g>
          <path className="ol-m" fill="#FFFFFF" d="M426,204 C450,210 478,208 502,202 C496,222 436,226 426,204 Z" />
          <path className="ol-s" fill="none" d="M442,213 C456,215 472,214 486,211" opacity={0.45} />
        </g>
      )}
    </g>

        </g>
      </g>
    </svg>
  );
};
