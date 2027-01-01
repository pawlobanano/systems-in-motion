export const vertex = `
  varying vec2 place;
  void main() {
    place = vec2(uv.x, 1.0 - uv.y);
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

export const fragment = `
  uniform sampler2D scene, panels;
  uniform bool restore, covered;
  uniform vec2 wedge, frost;
  uniform float unit, glow, melt, cap, bright;
  uniform vec3 ray[COUNT], neck, pointer, fill, text, sky, line, milk;
  uniform vec4 band[COUNT], mood[COUNT], whole, press, shade, caustic, outline, frame, view;
  varying vec2 place;
  vec2 pieceCentre;
  float pieceLife;

  const float DEPTH = 24.0;
  const float INDEX = 1.0 / 1.5;
  const int TAPS = 8;
  const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

  float halo(vec2 p, vec2 at, float radius) {
    vec2 gap = (p - at) / radius;
    return exp(-dot(gap, gap));
  }

  float sector(vec2 p, vec2 along, vec4 span) {
    float r = length(p);
    if (span.x < 0.0) return r - span.y;
    vec2 q = vec2(dot(p, along), abs(dot(p, vec2(-along.y, along.x))));
    vec2 side = vec2(q.y * wedge.x - q.x * wedge.y + span.z, max(span.x - r, r - span.y)) + span.w;
    return min(max(side.x, side.y), 0.0) + length(max(side, 0.0)) - span.w;
  }

  float field(vec2 p, float loose, out vec4 mixed) {
    float each[COUNT];
    float near = 1e4;
    for (int i = 0; i < COUNT; i++) {
      each[i] = sector(p, ray[i].xy, band[i]) - mood[i].x;
      near = min(near, each[i]);
    }
    float soft = loose + melt + neck.z * halo(p, neck.xy, 64.0) + press.w * halo(p, press.xy, 34.0);
    float sum = 0.0;
    float outer = 0.0;
    mixed = vec4(0.0);
    pieceCentre = vec2(0.0);
    pieceLife = 0.0;
    for (int i = 0; i < COUNT; i++) {
      float share = exp((near - each[i]) / soft);
      sum += share;
      mixed += share * mood[i];
      outer += share * band[i].y;
      pieceCentre += share * ray[i].xy * (band[i].x + band[i].y) * 0.5;
      pieceLife += share * ray[i].z;
    }
    mixed /= sum;
    pieceCentre /= sum;
    pieceLife /= sum;
    return max(near - soft * log(sum), length(p) - outer / sum - mixed.x);
  }

  vec3 behind(vec2 p, float lod) {
    vec2 at = (p - view.xy) / view.zw;
    vec3 colour = textureLod(scene, vec2(at.x, 1.0 - at.y), lod).rgb;
    if (!covered) return colour;
    at = (p - frame.xy) / frame.zw;
    vec4 panel = textureLod(panels, vec2(at.x, 1.0 - at.y), lod + 1.5);
    return colour * (1.0 - panel.a) + panel.rgb;
  }

  vec3 frosted(vec2 p, float radius) {
    float lod = max(log2(radius * unit * 0.7), 0.0);
    vec3 sum = behind(p, lod);
    for (int i = 0; i < TAPS; i++) {
      float turn = float(i) * 2.39996;
      sum += behind(p + vec2(cos(turn), sin(turn)) * radius * sqrt((float(i) + 0.5) / float(TAPS)), lod);
    }
    return sum / float(TAPS + 1);
  }

  vec3 legible(vec3 colour) {
    float y = dot(colour, LUMA);
    float low = cap / (y + cap);
    float high = cap / (1.0 - y + cap);
    return bright > 0.5 ? 1.0 - (1.0 - colour) * high : colour * low * mix(vec3(0.9, 0.98, 1.2), vec3(1.0), low);
  }

  void main() {
    if (restore) {
      gl_FragColor = texture2D(scene, vec2(place.x, 1.0 - place.y));
      return;
    }
    vec2 p = frame.xy + place * frame.zw;
    vec4 mixed, caster, unused;
    float d = field(p, 0.05, mixed);
    float lift = mixed.y, lamp = mixed.z, tint = mixed.w;
    float bend = whole.x, blur = whole.y, brim = whole.z, haze = whole.w;
    vec2 middle = pieceCentre;
    float life = pieceLife;
    float cover = clamp(0.5 - d * unit, 0.0, 1.0);
    vec4 around = vec4(0.0);
    if (cover < 1.0) {
      float fall = field(p - vec2(4.0, 7.0), 4.0, caster);
      float apart = 1.0 - 0.7 * clamp(melt / 6.0, 0.0, 1.0);
      float dim = shade.a * pieceLife * (1.0 + 0.6 * caster.y) * (1.0 - smoothstep(-10.0, 17.0 + 6.0 * caster.y, fall)) * apart;
      dim *= mix(1.25, 0.8, dot(behind(p, 5.0), LUMA));
      float lean = clamp((d - fall) / 8.0, 0.0, 1.0);
      float far = (d - 5.0) / 4.5;
      float focus = caustic.a * brim / 18.0 * life * apart * lean * lean * exp(-far * far);
      float ring = outline.a * life * (1.0 - smoothstep(0.0, 1.4, d));
      around = vec4(shade.rgb, 1.0) * dim;
      around = vec4(mix(caustic.rgb, pow(fill, vec3(0.4545)), 0.7 * caster.w), 1.0) * focus + around * (1.0 - focus);
      around = vec4(outline.rgb, 1.0) * ring + around * (1.0 - ring);
    }
    gl_FragColor = around;
    if (cover == 0.0) return;

    float depth = clamp(-d / brim, 0.0, 1.0);
    float edge = 1.0 - depth;
    vec2 climb = vec2(0.0);
    float span = clamp(-0.7 * d, 0.6, 11.0);
    for (int i = 0; i < 3 && depth < 1.0; i++) {
      vec2 way = vec2(cos(float(i) * 2.0944), sin(float(i) * 2.0944));
      climb += way * field(p + way * span, 0.05, unused) / (1.5 * span);
    }
    float steep = smoothstep(0.1, 1.0, length(climb));
    vec2 outward = normalize(climb + 1e-6) * steep;
    float rise = sqrt(1.0 - edge * edge);
    vec3 normal = normalize(vec3(outward * min(edge / max(rise, 0.02), 6.0), 1.0));
    vec3 bent = refract(vec3(0.0, 0.0, -1.0), normal, INDEX);
    vec2 shift = bent.xy / -bent.z * (DEPTH + brim * rise) * bend * life * (1.0 + 0.4 * lift);
    float bevel = 1.0 - normal.z;

    float words = min(1.6 * halo(p, middle + vec2(0.0, 5.0), 34.0), 1.0);
    float clear = max(smoothstep(0.15, 0.75, depth), words);
    vec3 seen = frosted(p + shift, max(mix(1.0, blur, clear) * life, 0.01));
    if (clear < 1.0) {
      vec3 sharp = behind(p + shift, 0.0);
      seen.r += (behind(p + shift * 0.94, 0.0).r - sharp.r) * (1.0 - clear) * 0.8;
      seen.b += (behind(p + shift * 1.06, 0.0).b - sharp.b) * (1.0 - clear) * 0.8;
    }
    vec3 colour = pow(max(seen, 0.0), vec3(2.2));
    float touch = glow * halo(p, press.xy, press.z);
    colour += touch * mix(sky, fill, 0.4) * 0.6;
    colour = mix(colour, legible(colour), smoothstep(0.0, 0.28, depth) * 0.8 + 0.2);
    colour = mix(mix(colour, milk, haze), milk * mix(0.25, 1.0, bright), frost.x);

    vec2 key = normalize(vec2(-1.0, -1.15));
    float side = dot(outward, key);
    float ground = dot(colour, LUMA);
    colour = mix(colour, fill * (bright > 0.5 ? 0.83 + 0.14 * ground : 0.94 + 1.2 * ground), tint) + lamp * sky * 0.45;
    vec3 mirror = pow(behind(p + outward * (12.0 + 26.0 * edge), 4.0), vec3(2.2));
    mirror = mix(mirror, legible(mirror), smoothstep(2.0, 5.0, -d));
    colour = mix(colour, mirror * mix(1.0, 1.06, bright) + sky * 0.12 * max(side, 0.0), bevel * (0.75 - 0.35 * tint) * (1.0 - words) * (1.0 - frost.y));
    colour *= 1.0 - bevel * 0.45 * max(-side, 0.0);

    float travel = pointer.z * halo(p, pointer.xy, 70.0);
    float gleam = line.x * pow(max(side, 0.0), 2.0) + line.y * pow(max(-side, 0.0), 3.0) + line.z + travel + touch * 0.5;
    float rim = steep * (1.0 - smoothstep(0.0, 0.5 + 0.05 * brim, abs(d + 0.6 + 0.028 * brim)));
    colour = mix(colour, mix(vec3(1.0), sky, 0.25 + 0.4 * max(-side, 0.0)), clamp(rim * gleam, 0.0, 1.0) * (1.0 - frost.y));
    colour = mix(colour, text, frost.y * (1.0 - smoothstep(1.4, 2.0, -d)));

    vec3 lit = mix(seen, pow(clamp(colour, 0.0, 1.0), vec3(1.0 / 2.2)), life);
    float solid = cover * smoothstep(0.0, 0.35, life);
    gl_FragColor = vec4(lit, 1.0) * solid + around * (1.0 - cover);
  }`;
