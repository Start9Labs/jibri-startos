export const DEFAULT_LANG = 'en_US'

const dict = {
  'Update Jitsi Meet to a version that supports Jibri.': 0,
  'Turn on Recording in Jitsi Meet.': 1,
  'None of the Jitsi Meet server addresses in the connection string answer. Check that both servers are on the same network.': 2,
  'The connection string has no address for meetings.': 3,
  'Run Connect to Jitsi first.': 4,
  'Jitsi Meet': 5,
  'Cannot reach Jitsi Meet at ${address}.': 6,
  "Jitsi Meet's certificate does not match the one it published. Get new connection details from Jitsi Meet.": 7,
  Recorder: 8,
  'Jibri is connecting to Jitsi Meet': 9,
  'Recording or streaming a meeting': 10,
  'Ready to record': 11,
  'The Jitsi Meet whose meetings this Jibri records': 12,
  'Turn on Recording so Jibri can record meetings.': 13,
  'Choose the Jitsi Meet this Jibri records for.': 14,
  'Connect to Jitsi': 15,
  'Choose the Jitsi Meet this Jibri records for: the one on this server, or one on another server.': 16,
  'On this server': 17,
  'On another server': 18,
  'Connection string': 19,
  'From the Recorder Connection Details action of Jitsi Meet on the other server, with "Allow recorders on other servers" turned on there.': 20,
  'That is not a connection string from Jitsi Meet. Copy it again from Recorder Connection Details.': 21,
  'Recordings Folder': 22,
  'Choose the shared volume Jibri saves recordings to, and the folder in it.': 23,
  'Shared volume': 24,
  'A shared volume appears here once you grant Jibri read and write access to it.': 25,
  Folder: 26,
  'Created in the shared volume if it does not exist. Each recording gets a subfolder of its own.': 27,
  'One folder name, without slashes': 28,
  'Grant Jibri read and write access to a shared volume first, then choose it here.': 29,
  'Grant Jibri a shared volume, then choose where it saves recordings.': 30,
  'Jibri no longer has the shared volume chosen in Recordings Folder. Grant it again, or choose another.': 31,
  'Jibri has read-only access to ${volume}. Grant it read and write access.': 32,
  'The shared volume ${volume} is not available.': 33,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
