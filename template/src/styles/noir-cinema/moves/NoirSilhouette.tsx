import React from 'react';
import {NOIR_COLORS as C} from '../palette';
import {TUNABLES} from '../tunables';

export function NoirSilhouette({tone = '#060608', rim = '#ece8df'}: {tone?: string; rim?: string}) {
  const id = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const glints = 'M148 35Q172 21 178 46L184 78 M193 87Q222 91 233 98L211 101 M183 110L191 125 184 127 M179 142L194 150 181 181 M182 189Q217 206 226 247';
  return (
    <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 260 380" style={{display: 'block', overflow: 'visible'}}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2=".22" y2="1">
          <stop stopColor={rim} stopOpacity={0.38} />
          <stop offset=".32" stopColor={C.shade} stopOpacity={0.58} />
          <stop offset="1" stopColor={tone} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path fill={tone} d="M16 380Q21 287 46 234Q54 216 87 186L78 147 104 140Q94 121 98 102
        L184 99 183 110 191 125 184 127 181 140 175 144 194 150 180 188Q219 208 228 253
        Q242 310 246 380Z" />
      <path fill={`url(#${id})`} d="M183 109L191 125 184 127 181 140 171 144 175 118Z
        M180 188Q219 208 228 253L244 363 214 274 201 259 205 226 170 214Z" />
      <path fill={tone} d="M101 82L108 43Q111 26 128 31L145 35Q172 21 178 46L185 83Q221 90 233 98
        Q220 105 162 108Q93 110 53 98Q71 89 101 82Z" />
      <path fill={C.charcoal} d="M112 44Q123 28 144 38L163 32Q167 35 157 41L141 46 135 63 131 46Z
        M104 73Q148 64 183 71L185 83Q148 75 102 82Z" />
      <path fill={`url(#${id})`} d="M164 32L170 37 175 72 183 77 178 46Q175 32 164 32Z
        M60 98Q122 78 232 98Q157 94 60 98Z" />
      <path fill={C.charcoal} d="M78 147L110 167 128 232 86 185Z M194 150L157 172 137 235 180 188Z
        M88 196L123 242 103 222 119 283 72 217Z M172 202L194 225 154 286 169 223 142 249Z" />
      <path fill={C.shade} d="M194 150L177 183 157 172Z M78 147L110 167 95 164Z" />
      <path d="M52 238Q73 247 70 338M202 240Q183 264 192 374M130 240L127 380" fill="none"
        stroke={C.charcoal} strokeWidth={2.3} />
      <path d={glints} fill="none" stroke={rim} strokeWidth={5} opacity={0.13} />
      <path d={glints} fill="none" stroke={rim} strokeWidth={1.45} opacity={TUNABLES.corridor.rimIntensity} />
      <path d="M158 171L194 150 M202 204Q221 219 225 243 M168 95L218 97" fill="none" stroke={rim} opacity={0.48} />
    </svg>
  );
}
