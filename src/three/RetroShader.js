import * as THREE from "three/webgpu";
import {bloom} from "three/addons/tsl/display/BloomNode.js";
import {
  Fn,
  clamp,
  dot,
  emissive,
  float,
  fract,
  mix,
  mrt,
  output,
  pass,
  screenSize,
  sin,
  smoothstep,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from "three/tsl";

export class RetroShader {
  constructor(renderer, scene, camera) {
    this.uniforms = {
      time: uniform(0),
      grain: uniform(0.045),
      grainScale: uniform(1),
      vignette: uniform(0.34),
      vignetteStart: uniform(0.25),
      vignetteEnd: uniform(0.78),
      saturation: uniform(0.68),
      aberration: uniform(0.0035),
      distortion: uniform(0.03),
      warmHighlights: uniform(0.22),
      coolShadows: uniform(0.18),
      warmTint: uniform(new THREE.Vector3(1.05, 0.98, 0.91)),
      coolTint: uniform(new THREE.Vector3(0.92, 0.97, 1.06)),
    };

    const scenePass = pass(scene, camera);
    scenePass.setMRT(mrt({output, emissive}));
    const sceneColor = scenePass.getTextureNode("output");
    const emissiveColor = scenePass.getTextureNode("emissive");
    const bloomPass = bloom(emissiveColor, 0.3, 0.2, 0.5);
    const uniforms = this.uniforms;

    this.postProcessing = new THREE.PostProcessing(renderer);
    this.postProcessing.outputNode = Fn(() => {
      const screenUv = uv();
      const centeredUv = screenUv.sub(0.5);
      const radiusSquared = dot(centeredUv, centeredUv);
      const distortedUv = clamp(
        screenUv.add(centeredUv.mul(radiusSquared).mul(uniforms.distortion)),
        vec2(0.001),
        vec2(0.999),
      );
      const chromaticOffset = centeredUv.mul(uniforms.aberration);
      const sourceColor = vec3(
        sceneColor.sample(distortedUv.add(chromaticOffset)).r.add(bloomPass.r),
        sceneColor.sample(distortedUv).g.add(bloomPass.g),
        sceneColor.sample(distortedUv.sub(chromaticOffset)).b.add(bloomPass.b),
      );

      const luminance = dot(sourceColor, vec3(0.2126, 0.7152, 0.0722));
      const desaturated = mix(
        vec3(luminance),
        sourceColor,
        uniforms.saturation,
      );
      const highlightAmount = smoothstep(0.55, 0.95, luminance)
        .mul(uniforms.warmHighlights);
      const shadowAmount = float(1)
        .sub(smoothstep(0.12, 0.45, luminance))
        .mul(uniforms.coolShadows);
      const warmColor = mix(
        desaturated,
        desaturated.mul(uniforms.warmTint),
        highlightAmount,
      );
      const tintedColor = mix(
        warmColor,
        warmColor.mul(uniforms.coolTint),
        shadowAmount,
      );

      const radius = radiusSquared.sqrt();
      const vignetteAmount = smoothstep(
        uniforms.vignetteStart,
        uniforms.vignetteEnd,
        radius,
      ).mul(uniforms.vignette);
      const vignetteFactor = float(1).sub(vignetteAmount);

      const noisePosition = screenUv
        .mul(screenSize)
        .mul(uniforms.grainScale)
        .add(vec2(uniforms.time.mul(37), uniforms.time.mul(17)));
      const grainNoise = fract(
        sin(dot(noisePosition, vec2(12.9898, 78.233))).mul(43758.5453),
      ).sub(0.5);
      const finalColor = tintedColor
        .mul(vignetteFactor)
        .add(grainNoise.mul(uniforms.grain));

      return vec4(finalColor, 1);
    })();
  }

  render() {
    this.postProcessing.render();
  }
}
