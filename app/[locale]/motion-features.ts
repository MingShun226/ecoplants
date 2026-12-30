/**
 * The `motion` feature bundle, in a module of its own so it can be imported
 * lazily (see providers.tsx). A default export is what `LazyMotion` expects
 * from an async loader.
 */
import { domAnimation } from "motion/react";

export default domAnimation;
