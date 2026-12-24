import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import Dashboard from '../pages/Dashboard'
import Accounts from '../pages/Accounts'
import Categories from '../pages/Categories'
import Expenses from '../pages/Expenses'
import Income from '../pages/Income'
import Reports from '../pages/Reports'
import Settings from '../pages/Settings'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <Dashboard />,
      },
      {
        path: 'contas',
        element: <Accounts />,
      },
      {
        path: 'categorias',
        element: <Categories />,
      },
      {
        path: 'despesas',
        element: <Expenses />,
      },
      {
        path: 'entradas',
        element: <Income />,
      },
      {
        path: 'relatorios',
        element: <Reports />,
      },
      {
        path: 'configuracoes',
        element: <Settings />,
      },
    ],
  },
])
