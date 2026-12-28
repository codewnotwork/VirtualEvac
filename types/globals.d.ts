/* Names the game uses that TypeScript can't see: older browser names, Apps Script's page object, and the DOM handled loosely,
   because $('id') returns a plain element. Only the type check reads this file; the game never loads it. */
declare const google: any;
interface Window { [name: string]: any }
interface Document { webkitFullscreenElement?: Element; webkitFullscreenEnabled?: boolean; webkitExitFullscreen?(): void }
interface EventTarget { [name: string]: any }
interface Element { [name: string]: any }
interface HTMLElement { [name: string]: any }
interface ParentNode { [name: string]: any }
