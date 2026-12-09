import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import {
  Route,
  Router,
  Switch,
} from 'react-router-dom';
import { Provider } from 'react-redux';
import { CookiesProvider } from 'react-cookie';

import { connectFor } from '@folio/stripes-connect';
import { Callout, HotKeys } from '@folio/stripes-components';

import ModuleRoutes from './ModuleRoutes';
import events from './events';
import { SESSION_READY_EVENT } from './components/Root/constants';

import {
  MainContainer,
  MainNav,
  ModuleContainer,
  ModuleTranslator,
  TitledRoute,
  Front,
  OIDCRedirect,
  OIDCLanding,
  SSOLanding,
  SSORedirect,
  Settings,
  HandlerManager,
  TitleManager,
  Logout,
  OverlayContainer,
  CreateResetPassword,
  CheckEmailStatusPage,
  ForgotPassword,
  ForgotUserName,
  LogoutRequired,
  AppCtxMenuProvider,
  SessionEventContainer,
  AppOrderProvider,
  QueryStateUpdater
} from './components';
import StaleBundleWarning from './components/StaleBundleWarning';
import EntitlementChangeBanner from './components/EntitlementChangeBanner';
import { StripesContext } from './StripesContext';
import { CalloutProvider } from './CalloutContext';
import AuthnLogin from './components/AuthnLogin';
import EntitlementLoader from './components/EntitlementLoader';

const RootWithIntl = ({
  disableAuth,
  handleRotation,
  history = {},
  isAuthenticated = false,
  queryClient,
  sessionTimeoutTimer,
  sessionTimeoutWarningTimer,
  stripes,
  token = ''
}) => {
  const connect = connectFor('@folio/core', stripes.epics, stripes.logger);
  const connectedStripes = stripes.clone({ connect });

  const [callout, setCallout] = useState(null);
  const [, setForceRenderFlag] = useState(false);

  const setCalloutDomRef = (ref) => {
    if (ref) {
      setCallout(ref);
    }
  };

  // Listen for SessionReady events and trigger re-render
  useEffect(() => {
    const handleSessionReady = () => {
      setForceRenderFlag(prev => !prev);
    };

    globalThis.addEventListener(SESSION_READY_EVENT, handleSessionReady);

    return () => {
      globalThis.removeEventListener(SESSION_READY_EVENT, handleSessionReady);
    };
  }, []);

  return (
    <StripesContext.Provider value={connectedStripes}>
      <CalloutProvider value={callout}>
        <ModuleTranslator>
          <EntitlementLoader>
            <TitleManager>
              <HotKeys
                keyMap={connectedStripes.bindings}
                attach={document.body}
                noWrapper
              >
                <Provider store={connectedStripes.store}>
                  <Router history={history}>
                    {isAuthenticated || token || disableAuth ?
                      <Switch>
                        <TitledRoute
                          name="logout"
                          path="/logout"
                          component={<Logout
                            sessionTimeoutTimer={sessionTimeoutTimer}
                            sessionTimeoutWarningTimer={sessionTimeoutWarningTimer}
                          />}
                        />
                        <Route>
                          <QueryStateUpdater stripes={connectedStripes} queryClient={queryClient} />
                          <MainContainer>
                            <AppCtxMenuProvider>
                              <AppOrderProvider>
                                <MainNav stripes={connectedStripes} queryClient={queryClient} />
                                {typeof connectedStripes?.config?.staleBundleWarning === 'object' && <StaleBundleWarning />}
                                <EntitlementChangeBanner />
                                <HandlerManager
                                  event={events.LOGIN}
                                  stripes={connectedStripes}
                                />
                                {(typeof connectedStripes.okapi !== 'object' || connectedStripes.discovery.isFinished) && (
                                  <ModuleContainer id="content">
                                    <OverlayContainer />
                                    <SessionEventContainer history={history} queryClient={queryClient} />
                                    <Switch>
                                      <TitledRoute
                                        name="home"
                                        path="/"
                                        key="root"
                                        exact
                                        component={<Front stripes={connectedStripes} />}
                                      />
                                      <TitledRoute
                                        name="ssoRedirect"
                                        path="/sso-landing"
                                        key="sso-landing"
                                        component={<SSORedirect stripes={connectedStripes} />}
                                      />
                                      <TitledRoute
                                        name="oidcRedirect"
                                        path="/oidc-landing"
                                        key="oidc-landing"
                                        component={<OIDCRedirect stripes={connectedStripes} />}
                                      />
                                      <TitledRoute
                                        name="forgotPassword"
                                        path="/forgot-password"
                                        component={<LogoutRequired headingId="stripes-core.label.forgotPassword" messageId="stripes-core.logoutRequired.forgotPassword" />}
                                      />
                                      <TitledRoute
                                        name="forgotUsername"
                                        path="/forgot-username"
                                        component={<LogoutRequired headingId="stripes-core.label.forgotUsername" messageId="stripes-core.logoutRequired.forgotUsername" />}
                                      />
                                      <TitledRoute
                                        name="settings"
                                        path="/settings"
                                        component={<Settings stripes={connectedStripes} />}
                                      />
                                      <ModuleRoutes stripes={connectedStripes} />
                                    </Switch>
                                  </ModuleContainer>
                                )}
                              </AppOrderProvider>
                            </AppCtxMenuProvider>
                          </MainContainer>
                          <Callout ref={setCalloutDomRef} />
                        </Route>
                      </Switch>
                      :
                      <Switch>
                        {/* The ? after :token makes that part of the path optional, so that token may optionally
                      be passed in via URL parameter to avoid length restrictions */}
                        <TitledRoute
                          name="CreateResetPassword"
                          path="/reset-password/:token?"
                          component={<CreateResetPassword stripes={connectedStripes} />}
                        />
                        <TitledRoute
                          name="ssoLanding"
                          exact
                          path="/sso-landing"
                          component={<CookiesProvider><SSOLanding stripes={connectedStripes} /></CookiesProvider>}
                          key="sso-landing"
                        />
                        <TitledRoute
                          name="oidcLanding"
                          exact
                          path="/oidc-landing"
                          component={<CookiesProvider><OIDCLanding handleRotation={handleRotation} stripes={stripes} /></CookiesProvider>}
                          key="oidc-landing"
                        />
                        <TitledRoute
                          name="forgotPassword"
                          path="/forgot-password"
                          component={<ForgotPassword stripes={connectedStripes} />}
                        />
                        <TitledRoute
                          name="forgotUsername"
                          path="/forgot-username"
                          component={<ForgotUserName stripes={connectedStripes} />}
                        />
                        <TitledRoute
                          name="checkEmail"
                          path="/check-email"
                          component={<CheckEmailStatusPage />}
                        />
                        <TitledRoute
                          name="logout"
                          path="/logout"
                          component={<Logout />}
                        />
                        <TitledRoute
                          name="login"
                          path="*"
                          component={<AuthnLogin handleRotation={handleRotation} stripes={connectedStripes} />}
                        />
                      </Switch>
                    }
                  </Router>
                </Provider>
              </HotKeys>
            </TitleManager>
          </EntitlementLoader>
        </ModuleTranslator>
      </CalloutProvider>
    </StripesContext.Provider>
  );
};

RootWithIntl.propTypes = {
  disableAuth: PropTypes.bool.isRequired,
  handleRotation: PropTypes.func.isRequired,
  isAuthenticated: PropTypes.bool,
  history: PropTypes.shape({}),
  queryClient: PropTypes.object.isRequired,
  sessionTimeoutTimer: PropTypes.shape({
    clear: PropTypes.func.isRequired,
    reset: PropTypes.func.isRequired,
  }).isRequired,
  sessionTimeoutWarningTimer: PropTypes.shape({
    clear: PropTypes.func.isRequired,
    reset: PropTypes.func.isRequired,
  }).isRequired,
  stripes: PropTypes.shape({
    clone: PropTypes.func.isRequired,
    config: PropTypes.object,
    epics: PropTypes.object,
    logger: PropTypes.object.isRequired,
    okapi: PropTypes.object.isRequired,
    store: PropTypes.object.isRequired
  }).isRequired,
  token: PropTypes.string,
};

export default RootWithIntl;
