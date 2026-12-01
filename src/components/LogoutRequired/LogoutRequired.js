import PropTypes from 'prop-types';
import { FormattedMessage } from 'react-intl';

import { Headline } from '@folio/stripes-components';

/**
 * Shown in place of the forgot-password / forgot-username forms when
 * the user already has an authenticated session.
 */
const LogoutRequired = ({ headingId, messageId }) => (
  <main style={{ padding: '2rem' }}>
    <Headline size="x-large" tag="h1">
      <FormattedMessage id={headingId} />
    </Headline>
    <p data-test-logout-required>
      <FormattedMessage id={messageId} />
    </p>
  </main>
);

LogoutRequired.propTypes = {
  headingId: PropTypes.string.isRequired,
  messageId: PropTypes.string.isRequired,
};

export default LogoutRequired;
