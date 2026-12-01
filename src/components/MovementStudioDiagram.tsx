import React from 'react';
import type { MovementDiagramKind } from '../utils/movementLibrary';

interface MovementStudioDiagramProps {
  kind: MovementDiagramKind;
  title: string;
}

/**
 * Clean 1:1 full-body studio movement diagram rendered in Genki's cohesive
 * slate-lavender / charcoal wellness palette when a movement does not yet have
 * a video or studio photograph attached. Never crops head, hands, or feet.
 */
export const MovementStudioDiagram: React.FC<MovementStudioDiagramProps> = ({
  kind,
  title,
}) => {
  const renderPose = () => {
    switch (kind) {
      case 'shoulder_drops':
        return (
          <g>
            {/* Floor shadow */}
            <ellipse cx="180" cy="312" rx="64" ry="8" fill="rgba(94,91,174,0.07)" />
            {/* Legs */}
            <rect x="152" y="186" width="56" height="28" rx="12" fill="#565864" />
            <path d="M155 205 L175 205 L169 298 L158 298 Z" fill="#565864" />
            <path d="M185 205 L205 205 L202 298 L191 298 Z" fill="#565864" />
            <rect x="153" y="296" width="19" height="11" rx="5" fill="#FAF9FC" stroke="#D4D2DF" strokeWidth="1.5" />
            <rect x="188" y="296" width="19" height="11" rx="5" fill="#FAF9FC" stroke="#D4D2DF" strokeWidth="1.5" />
            {/* Arms relaxed downward */}
            <path d="M144 124 Q138 176 141 226" stroke="#E4C5B3" strokeWidth="11" strokeLinecap="round" fill="none" />
            <path d="M216 124 Q222 176 219 226" stroke="#E4C5B3" strokeWidth="11" strokeLinecap="round" fill="none" />
            {/* Torso */}
            <path d="M144 118 Q180 112 216 118 L206 190 L154 190 Z" fill="#7673A8" />
            {/* Neck & head */}
            <rect x="173" y="92" width="14" height="26" rx="6" fill="#E4C5B3" />
            <circle cx="180" cy="58" r="9" fill="#483E46" />
            <ellipse cx="180" cy="76" rx="17" ry="19" fill="#E8CBB9" />
            <path d="M163 72 A17 17 0 0 1 197 72" fill="#483E46" />
            {/* Vertical release arrows beside shoulders */}
            <g stroke="#5E5BAE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <path d="M120 100 L120 134" />
              <path d="M114 128 L120 135 L126 128" />
              <path d="M115 106 L120 100 L125 106" opacity="0.4" />
              <path d="M240 100 L240 134" />
              <path d="M234 128 L240 135 L246 128" />
              <path d="M235 106 L240 100 L245 106" opacity="0.4" />
            </g>
          </g>
        );

      case 'wrist_circles':
        return (
          <g>
            <ellipse cx="180" cy="312" rx="64" ry="8" fill="rgba(94,91,174,0.07)" />
            {/* Legs */}
            <rect x="152" y="186" width="56" height="28" rx="12" fill="#565864" />
            <path d="M155 205 L175 205 L169 298 L158 298 Z" fill="#565864" />
            <path d="M185 205 L205 205 L202 298 L191 298 Z" fill="#565864" />
            <rect x="153" y="296" width="19" height="11" rx="5" fill="#FAF9FC" stroke="#D4D2DF" strokeWidth="1.5" />
            <rect x="188" y="296" width="19" height="11" rx="5" fill="#FAF9FC" stroke="#D4D2DF" strokeWidth="1.5" />
            {/* Torso */}
            <path d="M144 118 Q180 112 216 118 L206 190 L154 190 Z" fill="#7673A8" />
            {/* Forearms raised in front */}
            <path d="M145 124 L132 164 L148 164" stroke="#E4C5B3" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M215 124 L228 164 L212 164" stroke="#E4C5B3" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Open palms */}
            <circle cx="152" cy="164" r="8" fill="#E4C5B3" />
            <circle cx="208" cy="164" r="8" fill="#E4C5B3" />
            {/* Neck & head */}
            <rect x="173" y="92" width="14" height="26" rx="6" fill="#E4C5B3" />
            <circle cx="180" cy="58" r="9" fill="#483E46" />
            <ellipse cx="180" cy="76" rx="17" ry="19" fill="#E8CBB9" />
            <path d="M163 72 A17 17 0 0 1 197 72" fill="#483E46" />
            {/* Circular wrist orbit guides */}
            <g stroke="#5E5BAE" strokeWidth="2.2" fill="none">
              <circle cx="152" cy="164" r="18" strokeDasharray="4 4" opacity="0.55" />
              <path d="M140 151 A18 18 0 0 1 166 153" strokeLinecap="round" />
              <circle cx="208" cy="164" r="18" strokeDasharray="4 4" opacity="0.55" />
              <path d="M194 153 A18 18 0 0 1 220 151" strokeLinecap="round" />
            </g>
          </g>
        );

      case 'chest_opener':
        return (
          <g>
            <ellipse cx="180" cy="312" rx="64" ry="8" fill="rgba(94,91,174,0.07)" />
            {/* Legs */}
            <rect x="158" y="186" width="44" height="26" rx="12" fill="#565864" />
            <path d="M161 205 L178 205 L174 298 L163 298 Z" fill="#565864" />
            <path d="M182 205 L199 205 L196 298 L185 298 Z" fill="#565864" />
            <rect x="160" y="296" width="22" height="11" rx="5" fill="#FAF9FC" stroke="#D4D2DF" strokeWidth="1.5" />
            <rect x="182" y="296" width="22" height="11" rx="5" fill="#FAF9FC" stroke="#D4D2DF" strokeWidth="1.5" />
            {/* Arms clasped gently behind back (side-three-quarter angle) */}
            <path d="M170 128 L142 174 L158 194" stroke="#E4C5B3" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Torso open forward */}
            <path d="M162 118 Q186 112 202 126 L198 190 L160 190 Z" fill="#7673A8" />
            <rect x="174" y="92" width="14" height="26" rx="6" fill="#E4C5B3" />
            <circle cx="170" cy="64" r="8" fill="#483E46" />
            <ellipse cx="184" cy="76" rx="16" ry="18" fill="#E8CBB9" />
            {/* Chest expansion arcs */}
            <path d="M214 130 Q228 148 214 166" stroke="#5E5BAE" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <path d="M224 122 Q242 148 224 174" stroke="#5E5BAE" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.45" />
          </g>
        );

      case 'calf_raises':
        return (
          <g>
            {/* Desk support edge on right */}
            <rect x="234" y="162" width="66" height="9" rx="4" fill="#D9D5E6" />
            <rect x="282" y="171" width="10" height="138" rx="4" fill="#E3E0EE" />
            <ellipse cx="176" cy="312" rx="58" ry="8" fill="rgba(94,91,174,0.07)" />
            {/* Raised heels / tip-toe legs */}
            <rect x="154" y="174" width="44" height="28" rx="12" fill="#565864" />
            <path d="M158 195 L176 195 L172 286 L160 286 Z" fill="#565864" />
            <path d="M178 195 L196 195 L193 286 L181 286 Z" fill="#565864" />
            {/* Shoes angled up onto balls of feet */}
            <path d="M161 286 L186 303 L172 307 L154 293 Z" fill="#FAF9FC" stroke="#D4D2DF" strokeWidth="1.5" />
            <path d="M182 286 L207 303 L193 307 L175 293 Z" fill="#FAF9FC" stroke="#D4D2DF" strokeWidth="1.5" />
            {/* Torso + arm lightly on desk */}
            <path d="M156 108 L196 112 L194 178 L156 178 Z" fill="#7673A8" />
            <path d="M188 122 L214 152 L242 161" stroke="#E4C5B3" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <rect x="169" y="82" width="13" height="26" rx="6" fill="#E4C5B3" />
            <circle cx="164" cy="56" r="8" fill="#483E46" />
            <ellipse cx="178" cy="66" rx="16" ry="18" fill="#E8CBB9" />
            {/* Up/down heel motion cue */}
            <g stroke="#5E5BAE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <path d="M132 264 L132 296" />
              <path d="M126 271 L132 264 L138 271" />
              <path d="M126 289 L132 296 L138 289" opacity="0.5" />
            </g>
          </g>
        );

      case 'hip_circles':
        return (
          <g>
            <ellipse cx="180" cy="312" rx="70" ry="8" fill="rgba(94,91,174,0.07)" />
            {/* Wide stable stance */}
            <rect x="150" y="182" width="60" height="28" rx="13" fill="#565864" />
            <path d="M153 204 L173 204 L158 298 L146 298 Z" fill="#565864" />
            <path d="M187 204 L207 204 L214 298 L202 298 Z" fill="#565864" />
            <rect x="140" y="296" width="21" height="11" rx="5" fill="#FAF9FC" stroke="#D4D2DF" strokeWidth="1.5" />
            <rect x="199" y="296" width="21" height="11" rx="5" fill="#FAF9FC" stroke="#D4D2DF" strokeWidth="1.5" />
            {/* Hands on hips */}
            <path d="M148 122 L124 154 L150 184" stroke="#E4C5B3" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M212 122 L236 154 L210 184" stroke="#E4C5B3" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Torso */}
            <path d="M148 116 Q180 110 212 116 L206 186 L154 186 Z" fill="#7673A8" />
            <rect x="173" y="90" width="14" height="26" rx="6" fill="#E4C5B3" />
            <circle cx="180" cy="56" r="9" fill="#483E46" />
            <ellipse cx="180" cy="74" rx="17" ry="19" fill="#E8CBB9" />
            <path d="M163 70 A17 17 0 0 1 197 70" fill="#483E46" />
            {/* Horizontal hip orbit ellipse */}
            <ellipse cx="180" cy="196" rx="68" ry="18" fill="none" stroke="#5E5BAE" strokeWidth="2.2" strokeDasharray="5 5" opacity="0.65" />
            <path d="M236 186 A68 18 0 0 1 246 200" stroke="#5E5BAE" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <circle cx="246" cy="196" r="4.5" fill="#5E5BAE" />
          </g>
        );

      case 'eye_breath':
        return (
          <g>
            {/* Soft distant window horizon glow */}
            <rect x="234" y="64" width="76" height="104" rx="12" fill="#ECEAF6" stroke="#D7D3E8" strokeWidth="2" />
            <line x1="272" y1="64" x2="272" y2="168" stroke="#D7D3E8" strokeWidth="1.5" />
            <line x1="234" y1="116" x2="310" y2="116" stroke="#D7D3E8" strokeWidth="1.5" />
            {/* Calm seated silhouette looking gently toward window */}
            <rect x="100" y="186" width="64" height="9" rx="4" fill="#D8C7B4" />
            <rect x="104" y="195" width="7" height="106" rx="3" fill="#D8C7B4" />
            <rect x="152" y="195" width="7" height="106" rx="3" fill="#D8C7B4" />
            <rect x="98" y="114" width="8" height="78" rx="4" fill="#D8C7B4" />
            {/* Legs seated */}
            <path d="M114 188 L178 188 L184 294 L168 294 L162 206 L114 206 Z" fill="#565864" />
            <rect x="166" y="292" width="24" height="11" rx="5" fill="#FAF9FC" stroke="#D4D2DF" strokeWidth="1.5" />
            {/* Torso & relaxed arms on lap */}
            <path d="M112 118 L148 118 L152 190 L112 190 Z" fill="#7673A8" />
            <path d="M132 132 L144 176 L168 184" stroke="#E4C5B3" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <rect x="122" y="92" width="13" height="26" rx="6" fill="#E4C5B3" />
            <circle cx="116" cy="64" r="8" fill="#483E46" />
            <ellipse cx="131" cy="76" rx="16" ry="18" fill="#E8CBB9" />
            {/* Soft gaze & breath arc toward distant window */}
            <path d="M156 76 Q190 72 222 86" stroke="#5E5BAE" strokeWidth="2" strokeDasharray="4 4" fill="none" opacity="0.65" />
            <circle cx="152" cy="146" r="24" fill="rgba(94,91,174,0.08)" />
            <circle cx="152" cy="146" r="38" fill="rgba(94,91,174,0.05)" />
          </g>
        );

      case 'thread_needle':
      case 'childs_pose':
      case 'glute_bridge':
        return (
          <g>
            {/* Yoga mat */}
            <rect x="44" y="264" width="272" height="10" rx="5" fill="#DFDCE9" />
            {kind === 'childs_pose' ? (
              <g>
                {/* Hips back over heels, torso low, arms extended forward */}
                <path d="M104 252 Q126 218 158 228 L178 260 L92 260 Z" fill="#565864" />
                <path d="M144 218 Q186 206 220 236 L198 258 L142 246 Z" fill="#7673A8" />
                <path d="M214 242 L286 254" stroke="#E4C5B3" strokeWidth="10" strokeLinecap="round" fill="none" />
                <circle cx="222" cy="248" r="15" fill="#E8CBB9" />
                <path d="M208 242 A15 15 0 0 1 232 238" fill="#483E46" />
                {/* Soft breath wave above back */}
                <path d="M164 196 Q184 186 204 196" stroke="#5E5BAE" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.65" />
              </g>
            ) : kind === 'glute_bridge' ? (
              <g>
                {/* Supine bridge */}
                <circle cx="96" cy="246" r="15" fill="#E8CBB9" />
                <path d="M110 250 L182 204 L194 226 L120 260 Z" fill="#7673A8" />
                <path d="M180 202 L242 198 L266 258 L248 260 L232 216 L184 222 Z" fill="#565864" />
                <path d="M124 256 L196 256" stroke="#E4C5B3" strokeWidth="9" strokeLinecap="round" fill="none" />
                <path d="M188 184 L188 164" stroke="#5E5BAE" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M182 170 L188 163 L194 170" stroke="#5E5BAE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </g>
            ) : (
              <g>
                {/* Thread the needle on hands & knees */}
                <path d="M98 260 L114 260 L132 198 L162 206 L154 260 L170 260" stroke="#565864" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <path d="M138 194 L218 228 L206 248 L130 216 Z" fill="#7673A8" />
                {/* Threaded arm gliding along floor */}
                <path d="M210 236 L276 256" stroke="#E4C5B3" strokeWidth="10" strokeLinecap="round" fill="none" />
                <circle cx="222" cy="246" r="15" fill="#E8CBB9" />
                {/* Subtle rotation arc */}
                <path d="M206 184 A28 28 0 0 1 242 204" stroke="#5E5BAE" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                <path d="M235 204 L243 205 L242 197" stroke="#5E5BAE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </g>
            )}
          </g>
        );

      case 'half_split':
      case 'butterfly_fold':
      case 'side_stretch':
      case 'figure_four':
        return (
          <g>
            <rect x="44" y="264" width="272" height="10" rx="5" fill="#DFDCE9" />
            {kind === 'side_stretch' ? (
              <g>
                {/* Seated cross-legged side reach */}
                <path d="M126 256 Q180 232 234 256 Q180 272 126 256 Z" fill="#565864" />
                <path d="M156 172 Q178 164 198 176 L204 246 L152 246 Z" fill="#7673A8" />
                {/* Supporting arm down, reaching arm gently overhead */}
                <path d="M156 180 L124 252" stroke="#E4C5B3" strokeWidth="10" strokeLinecap="round" fill="none" />
                <path d="M196 178 Q206 122 152 108" stroke="#E4C5B3" strokeWidth="10" strokeLinecap="round" fill="none" />
                <circle cx="174" cy="144" r="16" fill="#E8CBB9" />
                <path d="M148 96 Q182 88 214 114" stroke="#5E5BAE" strokeWidth="2.2" strokeDasharray="4 4" fill="none" />
              </g>
            ) : kind === 'butterfly_fold' ? (
              <g>
                <path d="M124 256 Q180 230 236 256 Q180 272 124 256 Z" fill="#565864" />
                <path d="M154 176 L206 176 L202 246 L158 246 Z" fill="#7673A8" />
                <path d="M156 186 L150 238 L174 254" stroke="#E4C5B3" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <path d="M204 186 L210 238 L186 254" stroke="#E4C5B3" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <circle cx="180" cy="148" r="16" fill="#E8CBB9" />
                <path d="M120 226 Q112 240 120 252" stroke="#5E5BAE" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                <path d="M240 226 Q248 240 240 252" stroke="#5E5BAE" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              </g>
            ) : kind === 'figure_four' ? (
              <g>
                {/* Supine figure-four stretch */}
                <circle cx="94" cy="244" r="15" fill="#E8CBB9" />
                <path d="M108 246 L186 244 L186 260 L108 260 Z" fill="#7673A8" />
                <path d="M184 246 L232 194 L276 254" stroke="#565864" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <path d="M186 248 L216 218 L244 214" stroke="#6B6D7A" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <path d="M132 248 L206 212" stroke="#E4C5B3" strokeWidth="9" strokeLinecap="round" fill="none" />
              </g>
            ) : (
              <g>
                {/* Half-split hamstring stretch */}
                <path d="M108 256 L144 256 L144 196 L264 256" stroke="#565864" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <path d="M140 190 L204 176 L212 198 L148 212 Z" fill="#7673A8" />
                <path d="M196 184 L212 256" stroke="#E4C5B3" strokeWidth="9" strokeLinecap="round" fill="none" />
                <circle cx="222" cy="172" r="15" fill="#E8CBB9" />
                <path d="M244 226 Q262 232 268 248" stroke="#5E5BAE" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              </g>
            )}
          </g>
        );

      default:
        // Standing gentle lower-body / forward fold / mobility stance
        return (
          <g>
            <ellipse cx="180" cy="312" rx="64" ry="8" fill="rgba(94,91,174,0.07)" />
            <path d="M158 192 L176 192 L162 296 L148 296 Z" fill="#565864" />
            <path d="M184 192 L202 192 L218 296 L204 296 Z" fill="#565864" />
            <rect x="142" y="294" width="22" height="11" rx="5" fill="#FAF9FC" stroke="#D4D2DF" strokeWidth="1.5" />
            <rect x="200" y="294" width="22" height="11" rx="5" fill="#FAF9FC" stroke="#D4D2DF" strokeWidth="1.5" />
            <path d="M154 118 L206 118 L202 194 L158 194 Z" fill="#7673A8" />
            <path d="M154 126 L138 188 L152 214" stroke="#E4C5B3" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M206 126 L222 188 L208 214" stroke="#E4C5B3" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <rect x="173" y="92" width="14" height="26" rx="6" fill="#E4C5B3" />
            <circle cx="180" cy="58" r="9" fill="#483E46" />
            <ellipse cx="180" cy="76" rx="17" ry="19" fill="#E8CBB9" />
            <path d="M163 72 A17 17 0 0 1 197 72" fill="#483E46" />
            <path d="M126 248 Q180 230 234 248" stroke="#5E5BAE" strokeWidth="2.2" strokeDasharray="4 4" fill="none" opacity="0.6" />
          </g>
        );
    }
  };

  return (
    <div
      role="img"
      aria-label={`${title} demonstration illustration`}
      data-movement-diagram-kind={kind}
      className="w-full h-full flex items-center justify-center bg-gradient-to-b from-[#F5F4F8] via-[#F1F0F6] to-[#EAE8F1]"
    >
      <svg
        viewBox="0 0 360 360"
        className="w-full h-full max-w-full max-h-full"
        aria-hidden="true"
      >
        {renderPose()}
      </svg>
    </div>
  );
};
