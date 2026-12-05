import { Link, isRouteErrorResponse, useRouteError } from 'react-router'
import { NotFoundError } from '../data/timelines.ts'

export default function ErrorPage() {
  const error = useRouteError()
  const notFound = error instanceof NotFoundError || (isRouteErrorResponse(error) && error.status === 404)
  return (
    <main className="error-page">
      <h1 className="wordmark">{notFound ? 'Not on the shelf' : 'Something went wrong'}</h1>
      <p>
        {notFound
          ? 'There is no timeline at this address. It may have been renamed or removed.'
          : 'This page could not be loaded. Check your connection and reload the page.'}
      </p>
      <p>
        <Link to="/">See all timelines</Link>
      </p>
    </main>
  )
}
