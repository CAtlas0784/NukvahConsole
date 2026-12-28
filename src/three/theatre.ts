import * as THREE from 'three';
import { createStage } from './stage';
import { buildTsaritsa, REST, type Act, type LinkState } from './tsaritsa';
import { buildTwins, TWINS_AT } from './twins';
import { buildGenesis } from './genesis';
import { buildOpening, CUTS, END, FOV, TITLE } from './opening';
import { CLEAN, createGrade, type Grade } from './grade';
import { cue, loadCast, NAMES } from './cast';
import { loadProps, PROPS } from './props';

/** Loops run on one clock, so the cutscene and the login screen match when one turns into the other. */
const epoch = performance.now();

export interface Audience {
  /** The ring of elements answers this. */
  state: LinkState;
  /** Called when the cutscene reaches the login framing. */
  onOpeningEnd?: () => void;
  /** Called when M.E.T.A's title should appear and when it should go. */
  onTitle?: (shown: boolean) => void;
  /** Called every frame of the cutscene with its own time in seconds, for the music to follow. */
  onTime?: (t: number) => void;
  /** The cutscene does not start before this settles. */
  ready?: Promise<void>;
}

/**
 * The version 7.3 world running on a canvas of its own. The cutscene and the login screen are two
 * places to hang the same canvas: whoever holds it last keeps it, so nothing is built or uploaded twice.
 */
export interface Show {
  canvas: HTMLCanvasElement;
  /** Whether it was opened to play the cutscene. */
  opening: boolean;
  audience: Audience;
  /** Who has it on the page; null when nobody does. */
  holder: symbol | null;
  /** Leaves the cutscene, wherever it is, for the login framing. */
  settle: () => void;
  close: () => void;
}

let running: Show | null = null;

/** Hangs the show in `host`: the running one if it fits, or a new one. Returns how to let go of it. */
export function attend(host: HTMLElement, audience: Audience, reduced: boolean): () => void {
  const opening = !!audience.onOpeningEnd && !reduced;
  // The login screen takes the canvas over from the cutscene; a remount takes its own back.
  const fits = running && !reduced && (opening ? running.opening && !running.holder : true);
  const show = fits ? running! : open(opening, audience, reduced);
  running = show;
  const me = Symbol('holder');
  show.holder = me;
  show.audience = audience;
  if (!opening) show.settle();
  host.append(show.canvas);
  return () => {
    if (show.holder !== me) return;
    show.holder = null;
    setTimeout(() => {
      if (show.holder) return;
      show.close();
      if (running === show) running = null;
    }, 0);
  };
}

function open(opening: boolean, audience: Audience, reduced: boolean): Show {
  const canvas = document.createElement('canvas');
  canvas.className = 'block h-full w-full';
  canvas.setAttribute('aria-hidden', 'true');
  let gone = false;
  let playing = opening;
  let close = () => {};
  const show: Show = {
    canvas,
    opening,
    audience,
    holder: null,
    settle: () => {
      playing = false;
    },
    close: () => {
      gone = true;
      close();
      canvas.remove();
    },
  };

  const build = async () => {
    const [cast, props] = await Promise.all([loadCast(opening ? NAMES : ['anastasya', 'meta']), loadProps(opening ? PROPS : ['spike'])]);
    if (gone) return;
    const grader = createGrade();
    const bloom = { strength: 0.32, radius: 0.55, threshold: 0.97 };
    const stage = createStage(canvas, { bloom, reduced, fov: FOV, passes: [grader.pass], adaptive: true });
    close = stage.dispose;
    const world = buildTsaritsa(stage.renderer, cast, props, opening);
    close = () => {
      world.dispose();
      stage.dispose();
    };
    stage.renderer.toneMapping = THREE.NoToneMapping; // the cel shaders pick final colours
    stage.camera.far = 4000; // the palace and the sea of cloud lie far below
    stage.scene.add(world.group);

    const twins = opening ? buildTwins(cast) : null;
    const genesis = opening ? buildGenesis(TWINS_AT) : null;
    const film = twins && genesis && buildOpening(twins, genesis);
    if (film) stage.scene.add(twins.root, genesis.root, film.overlay);
    let titled = false;

    const rest = { at: new THREE.Vector3(), look: new THREE.Vector3() };
    /** Where the login screen rests: she stands clear of the form on wide screens, centred on narrow ones. */
    const frameLogin = () => {
      const { aspect } = stage.camera;
      const wide = aspect > 1.2;
      const distance = wide ? 12.4 : 14;
      const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * distance * aspect;
      // The form is about 440 px wide whatever the screen, so it takes a larger share of small ones.
      const dx = wide ? half * Math.max(0.13, 440 / canvas.clientWidth - 0.15) : 0;
      rest.at.set(dx, 1.75, distance);
      rest.look.set(dx, 3.5, 0);
    };
    const restingHeavenX = () => (canvas.clientWidth > 1200 ? 3.4 : stage.camera.aspect > 1.2 ? 1.7 : 2.3);

    await Promise.all([stage.warm(), opening ? audience.ready : undefined]);
    if (gone) return;
    let began = -1;
    let rested = -1;
    const sway = new THREE.Vector3();
    stage.onFrame((clock, pointer) => {
      if (began < 0) began = clock;
      const elapsed = clock - began;
      const { camera } = stage;
      const loop = reduced ? 2 : (performance.now() - epoch) / 1000;
      frameLogin();
      let act: Act | null = REST;
      let grade: Grade = CLEAN;
      let lower: THREE.PerspectiveCamera | null = null;
      world.heaven.position.x = restingHeavenX();
      if (playing && film) {
        const t = Math.min(elapsed, END);
        show.audience.onTime?.(t);
        ({ act, grade, lower } = film.direct(t, loop, camera, rest));
        if (t < CUTS[CUTS.length - 1]) world.heaven.position.x = 3.4; // the shots are framed around this
        world.group.visible = !!act;
        const title = t >= TITLE.from && t < TITLE.to;
        if (title !== titled) show.audience.onTitle?.((titled = title));
        if (elapsed >= END) {
          playing = false;
          show.audience.onOpeningEnd?.();
        }
      } else {
        // The first resting frame may follow any shot at all: put away whatever that one had out.
        cue.cut = rested < 0 && elapsed < END; // played to the end, hair and cloth just carry on
        if (rested < 0) {
          rested = clock;
          world.group.visible = true;
          if (film) twins.root.visible = genesis.root.visible = film.overlay.visible = false;
          camera.fov = FOV;
          camera.near = 0.1;
          camera.updateProjectionMatrix();
        }
        camera.position.copy(rest.at);
        // The pointer takes hold gently, so the last shot does not jump.
        const hold = Math.min(1, (clock - rested) / 2);
        if (!reduced) camera.position.add(sway.set(pointer.x * 0.22, -pointer.y * 0.12, 0).multiplyScalar(hold * hold * (3 - 2 * hold)));
        camera.lookAt(rest.look);
      }
      if (act) world.animate(loop, act, show.audience.state);
      world.face(camera);
      stage.split(lower);
      grader.set(grade, loop, camera.aspect);
    });
  };
  build().catch((error) => {
    if (gone) return;
    console.error('Login scene unavailable', error);
    close();
    close = () => {};
    playing = false;
    show.audience.onOpeningEnd?.(); // The page's own gradient stays visible and the form still works.
  });
  return show;
}
