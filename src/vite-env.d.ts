/// <reference types="vite/client" />

declare module '*.mdx?frontmatter' {
  const data: unknown;
  export default data;
}
