import React from 'react';

const palettes = {
  chair: ['#eac8a8', '#e1b58e'],
  lamp: ['#d3dcb9', '#bdcc9e'],
  shelf: ['#cbd8dc', '#afc4ca'],
  bike: ['#e5c7bd', '#d7aca0'],
  plant: ['#d5d9b8', '#bdc698'],
  speaker: ['#d7c9df', '#c5afd2'],
  box: ['#d9d7be', '#c3c2a3'],
};

const objects = {
  box: <g>
    <path d="M76 67l50-21 53 21-52 24z" fill="#e5bb78"/>
    <path d="M76 67l51 24v54l-51-24z" fill="#c68e4d"/>
    <path d="M127 91l52-24v54l-52 24z" fill="#d7a564"/>
    <path d="M102 56l52 23-11 5-52-23z" fill="#f1d092"/>
    <path d="M87 98l23 11m-23-4 16 8" fill="none" stroke="#875b32" strokeWidth="2"/>
  </g>,
  chair: <g transform="translate(4 1)">
    <path d="M83 113l-9 39 7 2 15-39m61-5 12 39 7-2-8-42" fill="#a8653e"/>
    <path d="M103 115l-2 39 7 2 8-40m43-6 3 35 6 1-1-39" fill="#b8784c"/>
    <path d="M76 79q-7-33 7-46 19-17 48-12 26 4 31 26l8 44-75 17z" fill="#bd6242"/>
    <path d="M83 72q-5-28 9-38 18-13 39-8 20 4 24 24l7 34-68 18z" fill="#de865e"/>
    <path d="M95 42q13-10 34-7m-37 13 8 35m4-46 9 42m4-46 9 42m4-40 10 37m2-30 9 30" fill="none" stroke="#a9583e" strokeWidth="1.5"/>
    <path d="M77 89l66-17 31 15-67 26z" fill="#ed9c6e"/>
    <path d="M77 89l30 20 67-22-1 13-66 25-30-21z" fill="#c46e4b"/>
    <path d="M87 94l21 13 56-18" fill="none" stroke="#a55c40" strokeWidth="1.5"/>
    <path d="M76 76q-10-4-12 4l4 17 14 7 2-10-9-5zM159 70q9-10 14-3l7 20-8 8-9-5z" fill="#cf7751"/>
  </g>,
  lamp: <g>
    <ellipse cx="128" cy="151" rx="37" ry="8" fill="#718349"/>
    <path d="M95 148q6-9 32-10 26 1 35 10-6 9-34 9-26 0-33-9z" fill="#a6ad63"/>
    <path d="M127 140l-2-76 24-27" fill="none" stroke="#34372a" strokeWidth="7"/>
    <path d="M127 140l-2-76 24-27" fill="none" stroke="#d9ab4d" strokeWidth="3"/>
    <path d="M136 37q7-17 24-11l12 25-48 12z" fill="#e7b657"/>
    <path d="M124 63l48-12q-10 17-48 12z" fill="#ffe19a"/>
    <path d="M145 32l9 19m-3-21 9 18" stroke="#a37634" strokeWidth="1.5"/>
    <circle cx="125" cy="64" r="4" fill="#b79241"/>
  </g>,
  shelf: <g transform="translate(1 0)">
    <path d="M71 47l100-17 20 12-98 22z" fill="#c8945c"/>
    <path d="M71 47l22 15v91l-22-13z" fill="#99683f"/>
    <path d="M93 62l98-20v91l-98 20z" fill="#d1a16b"/>
    <path d="M101 69l81-16v70l-81 17z" fill="#846344"/>
    <path d="M101 97l81-17v8l-81 18zm0 26 81-17v8l-81 17z" fill="#d3a169"/>
    <path d="M109 73l-1 21 8-2 1-21zm11-3-1 21 7-2 2-21z" fill="#a1b09a"/>
    <path d="M145 65l4 18 10-2-5-18zM131 100l1 18 9-2-2-18z" fill="#bb785a"/>
    <path d="M75 52v83m23-70v80m86-96v81" fill="none" stroke="#795738" strokeWidth="1.5"/>
    <path d="M72 140l-2 10 8 4 4-9m92-9-1 9 9-2 4-11" fill="#8b6040"/>
  </g>,
  bike: <g fill="none">
    <g stroke="#424237" strokeWidth="5"><circle cx="73" cy="119" r="27"/><circle cx="177" cy="119" r="27"/></g>
    <g stroke="#777563" strokeWidth="1.3">
      {[73,177].map(x => <g key={x}><path d={`M${x-25} 119h50 M${x} 94v50 M${x-18} 101l36 36 M${x-18} 137l36-36`}/></g>)}
    </g>
    <path d="M73 119l30-51 26 52 48-1-24-57-50 6 26 52-56-1" stroke="#333d32" strokeWidth="7"/>
    <path d="M73 119l30-51 26 52 48-1-24-57-50 6 26 52-56-1" stroke="#72986d" strokeWidth="4"/>
    <path d="M103 68l-5-14m-11-2h21m45 10 1-14 13-4" stroke="#3e3b32" strokeWidth="5"/>
    <circle cx="129" cy="120" r="7" fill="#c0ac87" stroke="#3e3b32" strokeWidth="2"/>
    <path d="M129 120l7 10h8" stroke="#3e3b32" strokeWidth="3"/>
  </g>,
  plant: <g>
    <path d="M100 113l9 40q18 10 37 0l9-40z" fill="#bd7651"/>
    <ellipse cx="127" cy="113" rx="28" ry="8" fill="#d89165"/>
    <ellipse cx="127" cy="113" rx="22" ry="5" fill="#634d35"/>
    <g fill="none" stroke="#536740" strokeWidth="3"><path d="M127 113q-3-43 4-78m-4 78q-13-35-29-56m30 54q15-35 34-52m-34 52q-22-18-40-25"/></g>
    <g fill="#789652">
      <path d="M131 65q-18-10-12-35 22 10 12 35zM130 52q2-26 22-33 5 23-22 33zM118 78q-26-1-33-28 23 2 33 28zM145 84q4-25 29-31-1 24-29 31zM111 99q-26 3-37-19 26-5 37 19zM134 94q-4-22 13-35 12 18-13 35z"/>
    </g>
    <path d="M107 125l7 23m7-21 3 25m12-25-3 25m13-27-5 21" stroke="#9f5e40" strokeWidth="1.5"/>
  </g>,
  speaker: <g>
    <path d="M83 49l60-14 23 12-57 15z" fill="#795c4c"/>
    <path d="M143 35l23 12v94l-23-12z" fill="#705442"/>
    <path d="M83 49l60-14v94l-60 16z" fill="#a47b5d"/>
    <path d="M90 56l46-11v78l-46 13z" fill="#54493c"/>
    <ellipse cx="113" cy="96" rx="18" ry="22" transform="rotate(10 113 96)" fill="#302f28"/>
    <ellipse cx="113" cy="96" rx="12" ry="16" transform="rotate(10 113 96)" fill="#696154"/>
    <ellipse cx="113" cy="96" rx="5" ry="7" fill="#35332a"/>
    <ellipse cx="115" cy="63" rx="8" ry="9" fill="#302f28"/>
    <path d="M149 49v70m7-66v73" stroke="#594334" strokeWidth="1.5"/>
  </g>,
};

export default function FindArt({ type }) {
  const [background, floor] = palettes[type] || palettes.chair;
  return <svg className="find-art" viewBox="0 0 250 170" role="img" aria-label={`${type} illustration`} preserveAspectRatio="xMidYMid slice">
    <rect width="250" height="170" fill={background}/>
    <circle cx="125" cy="77" r="65" fill="#fff" opacity=".17"/>
    <path d="M0 137q120-12 250 0v33H0z" fill={floor}/>
    <ellipse cx="128" cy="153" rx="61" ry="8" fill="#554d37" opacity=".18"/>
    <g stroke="#443b2c" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round">{objects[type]}</g>
  </svg>;
}
