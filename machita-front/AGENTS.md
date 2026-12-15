# AGENTS.md

## Stack

- Frontend: TanStack Start (React 19, file-based routes in `src/routes/`), Tailwind CSS v4, ui-sdk.
- Backend: Django REST API in `../machtia` (auth via httpOnly cookies). Routes under `/_app` use `ssr: false` because their data depends on those cookies.

## ui-sdk

Before using ui-sdk, follow the `ui-sdk` skill if it's installed, and read `node_modules/@ui-sdk/react/docs/llms.txt`.

To build a new component, also search `node_modules/@ui-sdk/react/docs/core.md` by heading, and read `rendering.md` next to it.
