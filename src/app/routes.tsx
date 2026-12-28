import type { RouteObject } from 'react-router'
import { QuestionListPage } from '@/pages/admin/QuestionListPage'
import { GoalPage } from '@/pages/GoalPage'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ProgressPage } from '@/pages/ProgressPage'
import { ReviewsPage } from '@/pages/ReviewsPage'
import { StudyPage } from '@/pages/StudyPage'
import { StudyResultPage } from '@/pages/StudyResultPage'
import { WordsPage } from '@/pages/WordsPage'
import { AdminLayout } from './AdminLayout'
import { AppRoot } from './AppRoot'
import { LearnerLayout } from './LearnerLayout'
import { RouteError } from './RouteError'

/** M0의 화면만 있다 (화면설계 1장). */
export const routes: RouteObject[] = [
  {
    element: <AppRoot />,
    errorElement: <RouteError />,
    children: [
      {
        element: <LearnerLayout showMenu />,
        children: [
          { path: '/', element: <HomePage /> },
          { path: '/reviews', element: <ReviewsPage /> },
          { path: '/words', element: <WordsPage /> },
          { path: '/progress', element: <ProgressPage /> },
        ],
      },
      {
        element: <LearnerLayout />,
        children: [
          { path: '/goal', element: <GoalPage /> },
          { path: '/study', element: <StudyPage /> },
          { path: '/study/result', element: <StudyResultPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      { element: <AdminLayout />, children: [{ path: '/admin/questions', element: <QuestionListPage /> }] },
    ],
  },
]
