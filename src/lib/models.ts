import type { Group } from 'three';

const cache = new Map<string, Promise<Group>>();

/** Carrega um .glb uma vez só. O loader é importado sob demanda junto com o three. */
export function loadModel(url: string): Promise<Group> {
  let p = cache.get(url);
  if (!p) {
    p = import('three/examples/jsm/loaders/GLTFLoader.js').then(
      ({ GLTFLoader }) =>
        new Promise<Group>((resolve, reject) =>
          new GLTFLoader().load(url, (g) => resolve(g.scene), undefined, reject),
        ),
    );
    cache.set(url, p);
  }
  return p;
}
