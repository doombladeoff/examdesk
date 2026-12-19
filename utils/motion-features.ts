// Подгружается лениво (см. MotionProvider), чтобы не раздувать первый бандл.
// domAnimation: animate/exit/variants/whileTap. Анимации layout (layoutId) не нужны:
// индикаторы меню и переключателя темы сделаны на CSS (см. dashboard-nav, theme-toggle).
import { domAnimation } from "motion/react";

export default domAnimation;
