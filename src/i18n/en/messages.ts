import type { VueMessageType } from 'vue-i18n'
import type { LocaleMessage } from '@intlify/core-base'

const en: LocaleMessage<VueMessageType> = {
  assistants: {
    banner: {
      badge: 'New',
      message: 'Manage your flights from Claude, ChatGPT, or Codex.',
      action: 'Connect an assistant',
    },
    title: 'Use FlyWeight from an AI assistant',
    intro:
      'Connect an assistant to your pilot account, then ask it to list your flights, create one, or add and update passenger and cargo loads.',
    serverURL: 'FlyWeight server URL',
    copy: 'Copy',
    copied: 'Copied the server URL.',
    copyCommand: 'Copy command',
    copiedCommand: 'Copied command',
    claude: {
      title: 'Claude',
      kind: 'Web, desktop, and mobile apps',
      step1:
        'In Claude, open [Customize] → [Connectors], then choose [Add] → [Add custom connector].',
      step2:
        'Enter `FlyWeight` as the name, paste the server URL, and choose [Continue]. Leave the settings on the next screen as they are.',
      step3: 'Choose [Add], sign in to FlyWeight, and choose [Allow access].',
    },
    chatgpt: {
      title: 'ChatGPT',
      kind: 'Web and desktop apps',
      step1:
        'In ChatGPT, open [Customize] → [Plugins], then choose [Add] → [Add custom MCP server].',
      step2:
        'Enter `FlyWeight` as the name and paste the server URL. Keep OAuth with automatic registration.',
      step3:
        'Choose [Create as a plugin], then [Connect]. Sign in to FlyWeight and choose [Allow access].',
    },
    claudeCode: {
      title: 'Claude Code',
      kind: 'Terminal',
      step1: 'Add FlyWeight from your terminal:',
      step2: 'In Claude Code, type `/mcp`, select [flyweight], and choose [Authenticate].',
      step3: 'Sign in to FlyWeight in the browser window that opens, and choose [Allow access].',
    },
    codex: {
      title: 'Codex',
      kind: 'Terminal',
      step1: 'Add FlyWeight from your terminal:',
      step2: 'Sign in. Codex opens FlyWeight in your browser:',
      step3: 'Sign in to FlyWeight and choose [Allow access].',
    },
    revoke:
      'To disconnect an assistant, open [My Account] → [Connected assistants] and choose [Revoke access].',
    privacy:
      'Connected assistants can read passenger weights. Only connect assistants you trust. Custom connections may depend on your assistant plan or workspace settings.',
    home: 'Back to home',
  },
  connections: {
    title: 'Connected assistants',
    connectTitle: 'Connect an assistant',
    requestTitle: 'An app calling itself “{name}” wants to access your FlyWeight account',
    callbackHost: 'Access will be sent to {host}.',
    signIn: "Sign in to review this assistant's request.",
    identity: 'Connecting as {name} ({email}).',
    switchAccount: 'Not you? Use a different account',
    request: 'This assistant is requesting permission to:',
    read: 'Read flights and passenger/cargo weights.',
    write: 'Create, edit, and delete flights and passenger/cargo loads.',
    privacy:
      'Passenger weights will be shared with this assistant. Only approve assistants you trust. You can revoke access in account settings.',
    destination: 'After your decision, return to: {url}',
    allow: 'Allow access',
    deny: 'Deny',
    loading: 'Loading connection details…',
    error: 'Unable to complete this request. Try connecting again from your assistant.',
    empty: 'No assistants are connected.',
    since: 'Connected {date}',
    revoke: 'Revoke access',
    revokeName: 'Revoke access for {name}',
    confirmRevoke: 'Revoke access for {name}? It will need to connect again to use FlyWeight.',
    revoked: 'Access revoked for {name}.',
    connectionHost: 'Access is sent to {host}',
    loadError: 'Unable to load connected assistants. Reload the page to try again.',
    revokeError: 'Unable to revoke access. Try again.',
  },
  title: 'FlyWeight',
  a11y: {
    skipToContent: 'Skip to main content',
  },
  account: {
    edit: {
      title: 'Edit Account',
      button: 'Update',
      changePassword: 'Change Password',
      checkEmail:
        'We sent a confirmation link to {email}. Your email address changes once you follow it.',
      success: 'Your account information has been changed.',
      weightUnit: {
        label: 'Weight unit',
        lb: 'Pounds (lb)',
        kg: 'Kilograms (kg)',
      },
      language: {
        label: 'Language',
      },
      passkeys: {
        title: 'Passkeys',
        empty: 'You haven’t registered any passkeys yet.',
        unsupported: 'Your browser doesn’t support passkeys.',
        labelPlaceholder: 'Name this passkey (e.g. "My iPhone")',
        passwordPlaceholder: 'Enter your password',
        passwordRequired: 'Enter your password to add a passkey.',
        add: 'Add passkey',
        rename: 'Rename',
        remove: 'Remove',
        save: 'Save',
        cancel: 'Cancel',
        unnamed: 'Unnamed passkey',
        lastUsed: 'Last used {duration} ago',
        justUsed: 'Last used just now',
        neverUsed: 'Never used',
        registered: 'Passkey registered.',
        renamed: 'Passkey renamed.',
        removed: 'Passkey removed.',
        registerError: 'Could not register passkey.',
        renameError: 'Could not rename passkey.',
        confirmRemove: 'Remove this passkey?',
      },
    },
    nav: {
      myAccount: 'My Account',
    },
  },
  cargo: {
    name: 'Description',
    bagsWeight: 'Weight',
    bagsWeightWithUnit: 'Weight ({unit})',
  },
  error: {
    badResponse: 'Invalid HTTP response {status}',
    emptyBody: 'Empty HTTP body',
    notFound: 'Not found',
    unknown: 'Unknown error',
  },
  field: {
    date: {
      placeholder: {
        click: 'Click to select',
        tap: 'Tap to select',
      },
      select: 'Select',
      cancel: 'Cancel',
    },
  },
  flight: {
    date: 'Date',
    description: 'Description',
  },
  flights: {
    finished: {
      body: '{name} has your weight info. See you in the skies!!',
      note: 'If you need to update your weight, just fill out {0} again. Your old information will be replaced.',
      formLink: 'the form',
      title: 'Thanks, {name}!',
      titleAnonymous: 'Thanks!',
    },
    list: {
      addFABAria: 'Add a Flight',
      empty: 'No flights yet.',
      flight: {
        passengers: 'no passengers | 1 passenger | {count} passengers',
      },
    },
    nav: {
      myFlights: 'My Flights',
      addFlight: 'Add a Flight',
      logout: 'Log Out',
    },
    new: {
      title: 'Create Flight',
      button: 'Create',
    },
    show: {
      authorized: {
        delete: 'Delete Flight',
        edit: {
          button: 'Update Flight',
        },
        header: {
          cargo: 'Cargo',
          passengers: 'Passengers',
          edit: 'Edit Flight',
        },
        none: 'Couldn’t find that flight',
        owner: 'Here’s what you can see that they can’t:',
        loads: {
          addAria: 'Add',
          averageWeight: '({pax} avg. passenger, {cargo} total cargo)',
          averageWeightLabel: 'avg weight',
          bags: 'Bags',
          bagsWithWeight: '{weight} bags',
          cargoAndBagsLabel: 'Cargo & bags',
          createButton: 'Add',
          noCargo: 'No cargo',
          noPassengers: 'No passengers',
          removeAria: 'Remove',
          totalWeight: 'Total',
        },
        share:
          'Share a link to this page with your passengers so they can privately add their weights. They will not be able to see anyone else’s weight, only add their own.',
        title: 'Flight on {date}',
      },
      unauthorized: {
        explanation:
          'Add your weight below so your pilot can plan for a safe takeoff. It will only be shared with the pilot, and only until one week after the flight.',
        form: 'My name is # [name] ## and I weigh # [weight] # pounds (with clothes on). ## My bags weigh around # [bags_weight] # pounds. ## [submit]',
        loads: {
          createButton: 'So pumped to go flying!',
        },
        privacy: 'Your weight is private — only the pilot sees totals',
        title: 'Are you going on a flight with {name} on {date}?',
      },
    },
  },
  home: {
    forgotPassword: {
      button: 'Send Instructions',
      cancelButton: 'Never Mind',
      description:
        'Enter the email address you used to sign up, and we’ll send you a link you can use to reset your password:',
      success:
        'If {email} is a valid account, then an email has been sent to that address with instructions on how to reset your password.',
      title: 'Forgot your password?',
      turnstileFailed: 'Please complete the verification challenge.',
    },
    logIn: {
      button: 'Log In',
      error: 'Couldn’t log you in: {error}',
      forgotPassword: 'I forgot my password :(',
      turnstileFailed: 'Please complete the verification challenge.',
    },
    nav: {
      logIn: 'Log In',
      signUp: 'Sign Up',
    },
    resetPassword: {
      button: 'Change Password',
      mismatch: 'Passwords do not match.',
      success: 'Your password has been changed. You can now log in with your new password.',
      title: 'Reset Password',
      tokenError: 'Reset token {error}.',
    },
    signUp: {
      button: 'Sign Up',
      checkEmail:
        'Check your email — we sent a link to {email}. Follow it to confirm your address and choose a password.',
      error: 'Couldn’t sign you up: {error}',
      logInLink: 'Back to log in',
      turnstileFailed: 'Please complete the verification challenge.',
    },
    verifyAccount: {
      button: 'Set Password and Log In',
      failure: 'Verification failed: {error}.',
      intro:
        'Your email address is confirmed once you choose a password. You’ll be logged in right after.',
      mismatch: 'Passwords do not match.',
      title: 'Choose a password',
    },
    verifyLoginChange: {
      button: 'Confirm New Email',
      failure: 'Couldn’t confirm your new email: {error}.',
      intro: 'Confirm that you want to log in with the address this link was sent to.',
      pending: 'Confirming your new email…',
      success: 'Your email address has been updated. Use it the next time you log in.',
      title: 'Confirm your new email',
    },
    welcome: {
      description:
        '{title} is a website that lets passengers discreetly inform pilots of their weight in a private manner. No account is necessary for passengers and no one but the pilot can see each passenger’s weight.',
      subtitle: 'Passenger weights in the cloud! (Not that kind of cloud.)',
    },
  },
  messages: {
    loading: 'Loading…',
  },
  notFound: {
    message: 'We couldn’t find that page. It may have moved or never existed.',
    goHome: 'Back to home',
  },
  passenger: {
    name: 'Passenger name',
    weight: 'Weight',
    weightWithUnit: 'Weight ({unit})',
    bagsWeight: 'Bags weight',
    bagsWeightWithUnit: 'Bags weight ({unit})',
  },
  pilot: {
    current_password: 'Current password',
    email: 'Email',
    name: 'Name',
    password: 'New password',
    password_confirmation: 'Password confirmation',
  },
  session: {
    password: 'Password',
  },
}
export default en
