/** EDL (Eye-Dome Lighting) material props for deck.gl PointCloudLayer. */
export interface EdlMaterialProps {
  lighting: boolean;
  material: {
    ambient: number;
    diffuse: number;
    shininess: number;
    specularColor: [number, number, number];
  };
}

export function edlMaterial(enabled: boolean): EdlMaterialProps {
  if (!enabled) {
    return {
      lighting: false,
      material: {
        ambient: 0.35,
        diffuse: 0.6,
        shininess: 32,
        specularColor: [51, 51, 51],
      },
    };
  }
  return {
    lighting: true,
    material: {
      ambient: 0.2,
      diffuse: 0.85,
      shininess: 64,
      specularColor: [180, 180, 180],
    },
  };
}
