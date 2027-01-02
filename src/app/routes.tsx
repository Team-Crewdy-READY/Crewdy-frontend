import { lazy } from 'react'
import type { RouteObject } from 'react-router'
import { GoalPage } from '@/pages/GoalPage'
import { HomePage } from '@/pages/HomePage'
import { LoginPage } from '@/pages/LoginPage'
import { MyPage } from '@/pages/MyPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ProgressPage } from '@/pages/ProgressPage'
import { ReviewsPage } from '@/pages/ReviewsPage'
import { StudyPage } from '@/pages/StudyPage'
import { StudyResultPage } from '@/pages/StudyResultPage'
import { WordsPage } from '@/pages/WordsPage'
import { AdminLayout } from './AdminLayout'
import { AppRoot } from './AppRoot'
import { ForRole } from './ForRole'
import { LearnerLayout } from './LearnerLayout'
import { RouteError } from './RouteError'

/** 관리자 화면은 따로 나눈다. ForRole이 콘텐츠 관리자인 것을 본 뒤에 받아서, 학습자는 받지 않는다 */
const QuestionListPage = lazy(() => import('@/pages/admin/QuestionListPage').then((file) => ({ default: file.QuestionListPage })))

/** 화면설계 1장. 역할이 다르면 ForRole이 막는다 */
const screens: RouteObject[] = [
  {
    element: <AppRoot />,
    errorElement: <RouteError />,
    children: [
      {
        element: <ForRole only="LEARNER" />,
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
              { path: '/me', element: <MyPage /> },
              { path: '/study', element: <StudyPage /> },
              { path: '/study/result', element: <StudyResultPage /> },
            ],
          },
        ],
      },
      {
        element: <ForRole only="CONTENT_ADMIN" />,
        children: [{ element: <AdminLayout />, children: [{ path: '/admin/questions', element: <QuestionListPage /> }] }],
      },
      { element: <LearnerLayout />, children: [{ path: '*', element: <NotFoundPage /> }] },
    ],
  },
]

/** 로그인 화면은 GET /api/me를 먼저 부르는 AppRoot의 밖에 둔다. 안에 두면 401이 되풀이된다 */
export const routes: RouteObject[] = [
  {
    element: <LearnerLayout />,
    errorElement: <RouteError />,
    children: [{ path: '/login', element: <LoginPage routes={screens} /> }],
  },
  ...screens,
]
