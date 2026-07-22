import React from 'react';
import ReactDOM from 'react-dom/client';
import { router } from '~/routes';
import { RouterProvider } from 'react-router';
import { FFDocProvider } from '@frankframework/doc-library-react';

ReactDOM.createRoot(document.querySelector('#root')!).render(
  <React.StrictMode>
    <FFDocProvider jsonUrl="/example-ffdoc.json">
      <RouterProvider router={router} />
    </FFDocProvider>
  </React.StrictMode>,
);
