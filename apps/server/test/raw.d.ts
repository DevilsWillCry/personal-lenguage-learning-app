// Vite `?raw` imports (fixtures and content read as strings: the Workers pool has no node fs).
declare module "*?raw" {
  const content: string;
  export default content;
}
