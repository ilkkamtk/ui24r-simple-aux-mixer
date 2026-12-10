import { useMixer, useMixerSnapshot } from '../mixer/mixer-hooks'
import { selectAuxes } from '../mixer/selectors'
import { backToList, navigate } from '../router'
import { Button, ConnectionBanner, Header } from '../ui/components'

export function SelectAux() {
  const { aux: selected, selectAux } = useMixer()
  const { state } = useMixerSnapshot()
  const auxes = selectAuxes(state)

  const choose = (aux: number) => {
    selectAux(aux)
    // Palaa kanavalistaan riippumatta siitä, tultiinko tänne asetuksista vai ensikäynnistyksestä.
    backToList()
  }

  return (
    <div className="screen">
      <Header
        title="Valitse monitori"
        right={<Button small label="Asetukset" onClick={() => navigate({ name: 'settings' })} />}
      />
      <ConnectionBanner />
      <main className="list">
        {auxes.length === 0 ? (
          <p className="empty">Odotetaan mikserin tietoja…</p>
        ) : (
          <p className="hint">Mihin monitoriin sinun säätösi menevät?</p>
        )}
        {auxes.map((item) => {
          const isSelected = selected === item.aux || (item.stereo && selected === item.aux + 1)
          return (
            <button
              key={item.aux}
              type="button"
              className={isSelected ? 'row row-selected' : 'row'}
              aria-pressed={isSelected}
              onClick={() => choose(item.aux)}>
              <span className="row-name">{item.label}</span>
              {isSelected && <span className="check">✓</span>}
            </button>
          )
        })}
      </main>
    </div>
  )
}
