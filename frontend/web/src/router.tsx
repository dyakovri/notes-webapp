// frontend/web/src/router.tsx
import { createBrowserRouter } from "react-router-dom";
import App from "./App";
import NotesPage from "./pages/NotesPage";
import TokensPage from "./pages/TokensPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <NotesPage view="all" /> },
      { path: "pinned", element: <NotesPage view="pinned" /> },
      { path: "archived", element: <NotesPage view="archived" /> },
      { path: "tags/:tagId", element: <NotesPage view="all" filterByTag /> },
      { path: "notes/:noteId", element: <NotesPage view="all" openModal /> },
      { path: "tokens", element: <TokensPage /> },
    ],
  },
]);
