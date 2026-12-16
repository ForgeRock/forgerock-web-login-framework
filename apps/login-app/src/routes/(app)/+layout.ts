/**
 *
 * Copyright © 2025-2026 Ping Identity Corporation. All right reserved.
 *
 * This software may be modified and distributed under the terms
 * of the MIT license. See the LICENSE file for details.
 *
 **/

import '../../app.css';
import { initialize as initializeJourneys } from '$journey/config.store';
import { setCustomBundleUrl } from '$public/custom-bundle-url.store';
import { initialize as initializeLinks } from '$public/links.store';
import { initialize as initializeStyles } from '$public/style.store';

import type { LayoutLoad } from './$types';

export const load: LayoutLoad = ({ data }) => {
  initializeJourneys();
  setCustomBundleUrl(data.customBundleUrl ?? null);

  initializeLinks({
    termsAndConditions: 'https://www.forgerock.com/terms',
  });

  if (data.idmTheme || data.themeCatalog) {
    initializeStyles({
      ...(data.idmTheme && { theme: data.idmTheme }),
      ...(data.themeCatalog && { themeCatalog: data.themeCatalog }),
      ...(data.idmTheme?.logo && {
        logo: {
          light: data.idmTheme.logo,
          dark: data.idmTheme.logo,
        },
      }),
    });
  }

  return data;
};
