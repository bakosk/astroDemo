/// <reference path="../.astro/types.d.ts" />

declare namespace App {
  interface SessionData {
    user: { sub: string; email: string; name: string };
    authState: string;
    authNonce: string;
  }
}
