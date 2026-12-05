import { createBrowserRouter } from 'react-router'
import { loadIndex, loadTimeline } from './data/timelines.ts'
import ErrorPage from './pages/ErrorPage.tsx'
import Home from './pages/Home.tsx'
import AxisView from './pages/AxisView.tsx'
import StoryView from './pages/StoryView.tsx'
import TimelineLayout from './pages/TimelineLayout.tsx'

export const router = createBrowserRouter(
  [
    {
      errorElement: <ErrorPage />,
      children: [
        { index: true, element: <Home />, loader: () => loadIndex() },
        {
          path: ':slug',
          id: 'timeline',
          element: <TimelineLayout />,
          loader: async ({ params }) => {
            const [timeline, index] = await Promise.all([loadTimeline(params.slug!), loadIndex()])
            return { timeline, volume: index.find((t) => t.slug === params.slug)?.volume }
          },
          // the filters and the selected event live in the URL: switching views keeps the same data
          shouldRevalidate: ({ currentParams, nextParams }) => currentParams.slug !== nextParams.slug,
          children: [
            { index: true, element: <StoryView /> },
            { path: 'axis', element: <AxisView /> },
          ],
        },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') },
)
