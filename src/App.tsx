import { MixerProvider } from './mixer/MixerProvider'
import { useWakeLock } from './platform/device'
import { useRoute } from './router'
import { ChannelControl } from './views/ChannelControl'
import { ChannelList } from './views/ChannelList'
import { SelectAux } from './views/SelectAux'
import { Settings } from './views/Settings'

function CurrentView() {
  const route = useRoute()
  switch (route.name) {
    case 'list':
      return <ChannelList />
    case 'channel':
      return <ChannelControl key={route.id} id={route.id} />
    case 'settings':
      return <Settings />
    case 'select-aux':
      return <SelectAux />
  }
}

export default function App() {
  // Näyttö pysyy päällä niin kauan kuin sovellus on auki.
  useWakeLock()

  return (
    <MixerProvider>
      <CurrentView />
    </MixerProvider>
  )
}
