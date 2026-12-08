import PropTypes from 'prop-types';
import { FormattedMessage } from 'react-intl';

import { Headline } from '@folio/stripes-components';

import css from './LogoutRequired.css';

/**
 * Full-screen message, styled like the 404 page, shown in place of the
 * forgot-password / forgot-username forms when the user already has an
 * authenticated session.
 */
const LogoutRequired = ({ headingId, messageId }) => (
  <div className={css.titleWrap}>
    <Headline
      faded
      tag="h1"
      margin="none"
      className={css.title}
    >
      <FormattedMessage id={headingId} />
    </Headline>
    <Headline
      faded
      tag="h3"
      margin="none"
      className={css.title}
      data-test-logout-required
    >
      <FormattedMessage id={messageId} />
    </Headline>
  </div>
);

LogoutRequired.propTypes = {
  headingId: PropTypes.string.isRequired,
  messageId: PropTypes.string.isRequired,
};

export default LogoutRequired;
