export const isHanzi = (ch: string): boolean => /^\p{Script=Han}$/u.test(ch);
