import { useState } from 'react';
import { Download, FilePlus2, Map, Paintbrush, Redo2, Save, Undo2, Upload } from 'lucide-react';
import { api, download } from './api';
import { CityMap } from './CityMap';
import { Button } from './components/ui/button';
import { useScenario } from './Labs';
import type { Equipment, Incident, Point, Preset, Scenario, Terrain, Vehicle, Victim } from './types';
import { terrains } from './types';
import { Coordinates, Empty, Legend, Panel, ScenarioSelect } from './ui';

const blank = (width: number, height: number): Scenario => ({
  name: 'New City',
  description: '',
  grid: Array.from({ length: height }, () => Array<Terrain>(width).fill('road')),
  vehicles: [],
  victims: [],
  incidents: [],
  costs: {},
  seed: 42,
  hospital_capacity: 12,
});
const isSame = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1];
const isBlocked = (terrain: Terrain) => ['blocked', 'building', 'commercial', 'water'].includes(terrain);
const equipment: Equipment[] = ['medical', 'fire', 'extrication', 'water'];
const idFor = (objects: { id: string }[], prefix: string) => {
  let id = 1;
  while (objects.some((item) => item.id === `${prefix}_${id}`)) id++;
  return `${prefix}_${id}`;
};
export function Editor({ presets, onSave }: { presets: Preset[]; onSave: () => void }) {
  const { id, setId, scenario, setScenario, error, setError } = useScenario('basic');
  const [tool, setTool] = useState<
    'terrain' | 'victim' | 'ambulance' | 'firetruck' | 'rescue' | 'incident' | 'erase'
  >('terrain');
  const [terrain, setTerrain] = useState<Terrain>('road');
  const [cell, setCell] = useState<Point>([0, 0]);
  const [width, setWidth] = useState(18);
  const [height, setHeight] = useState(12);
  const [incident, setIncident] = useState<Incident['kind']>('fire');
  const [tick, setTick] = useState(0);
  const [past, setPast] = useState<Scenario[]>([]);
  const [future, setFuture] = useState<Scenario[]>([]);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  function update(next: Scenario) {
    if (scenario) setPast([...past.slice(-28), scenario]);
    setFuture([]);
    setScenario(next);
    setNotice('');
    setError('');
  }
  function undo() {
    if (!scenario || !past.length) return;
    setFuture([...future, scenario]);
    setScenario(past[past.length - 1]);
    setPast(past.slice(0, -1));
  }
  function redo() {
    if (!scenario || !future.length) return;
    setPast([...past, scenario]);
    setScenario(future[future.length - 1]);
    setFuture(future.slice(0, -1));
  }
  function apply(point: Point) {
    setCell(point);
    if (!scenario || !scenario.grid[point[1]]?.[point[0]]) {
      setError('Choose a cell inside the city.');
      return;
    }
    const current = scenario.grid[point[1]][point[0]];
    const occupied = [...scenario.vehicles, ...scenario.victims].some((item) =>
      isSame(item.position, point),
    );
    if (
      (tool === 'terrain' && occupied && isBlocked(terrain)) ||
      (['victim', 'ambulance', 'firetruck', 'rescue'].includes(tool) && (occupied || isBlocked(current)))
    ) {
      setError('Entities require different traversable cells.');
      return;
    }
    const next = structuredClone(scenario);
    if (tool === 'terrain') next.grid[point[1]][point[0]] = terrain;
    if (tool === 'erase') {
      next.vehicles = next.vehicles.filter((item) => !isSame(item.position, point));
      next.victims = next.victims.filter((item) => !isSame(item.position, point));
      next.incidents = next.incidents.filter((item) => !isSame(item.position, point));
    }
    if (tool === 'victim')
      next.victims.push({
        id: idFor(next.victims, 'victim'),
        position: point,
        severity: 'critical',
        requires: 'medical',
        hospital: true,
      });
    if (tool === 'incident') next.incidents.push({ position: point, kind: incident, tick });
    if (tool === 'ambulance' || tool === 'firetruck' || tool === 'rescue')
      next.vehicles.push({
        id: idFor(next.vehicles, 'unit'),
        position: point,
        kind: tool,
        equipment: tool === 'firetruck' ? ['fire', 'extrication'] : ['medical'],
        available: true,
        capacity: 1,
        fuel: 300,
        mission_limit: 250,
      });
    update(next);
  }
  function updateVictim(victim: Victim) {
    if (scenario)
      update({
        ...scenario,
        victims: scenario.victims.map((item) => (item.id === victim.id ? victim : item)),
      });
  }
  function updateVehicle(vehicle: Vehicle) {
    if (scenario)
      update({
        ...scenario,
        vehicles: scenario.vehicles.map((item) => (item.id === vehicle.id ? vehicle : item)),
      });
  }
  async function save() {
    setBusy(true);
    setError('');
    try {
      const result = await api<{ id: string }>('scenarios', scenario);
      onSave();
      setId(result.id);
      setNotice('Scenario saved. It is available from every scenario selector.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function importFile(file?: File) {
    if (!file) return;
    try {
      if (file.size > 131072) throw new Error('Scenario file exceeds 128 KiB.');
      update(await api<Scenario>('scenarios/validate', JSON.parse(await file.text())));
      setNotice('Scenario imported. Save it to add it to your library.');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const victim = scenario?.victims.find((item) => isSame(item.position, cell));
  const vehicle = scenario?.vehicles.find((item) => isSame(item.position, cell));
  return (
    <>
      <div className="title-row">
        <div>
          <div className="eyebrow">
            <span /> OPERATIONS
          </div>
          <h1>Scenario &amp; Map Editor</h1>
          <p>Design a city, place rescue resources, and save a validated simulation scenario.</p>
        </div>
        <Button variant="primary" disabled={!scenario || busy} onClick={save}>
          <Save size={16} />
          Save scenario
        </Button>
      </div>
      <Panel title="Scenario library" icon={<Map size={17} />}>
        <div className="form-row">
          <ScenarioSelect
            presets={presets}
            value={id}
            onChange={(value) => {
              setId(value);
              setPast([]);
              setFuture([]);
              setNotice('');
            }}
          />
          <label className="field">
            Width
            <input
              type="number"
              min={3}
              max={48}
              value={width}
              onChange={(e) => setWidth(+e.target.value)}
            />
          </label>
          <label className="field">
            Height
            <input
              type="number"
              min={3}
              max={48}
              value={height}
              onChange={(e) => setHeight(+e.target.value)}
            />
          </label>
          <Button
            disabled={
              width < 3 ||
              width > 48 ||
              height < 3 ||
              height > 48 ||
              !Number.isInteger(width) ||
              !Number.isInteger(height)
            }
            onClick={() => update(blank(width, height))}
          >
            <FilePlus2 size={16} />
            New city
          </Button>
          <Button
            disabled={!scenario}
            onClick={async () => {
              try {
                update(await api<Scenario>(`scenarios/${id}`));
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            Reset draft
          </Button>
          <label className="button button-secondary import">
            <Upload size={16} />
            Import JSON
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                void importFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          <Button disabled={!scenario} onClick={() => download('rescueroute-scenario.json', scenario)}>
            <Download size={16} />
            Export JSON
          </Button>
        </div>
        {error && (
          <p role="alert" className="inline-error">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="inspector-note success-text">
            {notice}
          </p>
        )}
      </Panel>
      {scenario && (
        <div className="workspace-grid">
          <Panel
            title="City canvas"
            icon={<Paintbrush size={17} />}
            extra={
              <div className="button-group">
                <Button aria-label="Undo" disabled={!past.length} onClick={undo}>
                  <Undo2 size={16} />
                </Button>
                <Button aria-label="Redo" disabled={!future.length} onClick={redo}>
                  <Redo2 size={16} />
                </Button>
              </div>
            }
          >
            <div className="map-actionbar" aria-label="Map brushes">
              {(
                [
                  ['terrain', 'Paint terrain'],
                  ['victim', 'Place victim'],
                  ['ambulance', 'Ambulance'],
                  ['firetruck', 'Fire truck'],
                  ['rescue', 'Rescue van'],
                  ['incident', 'Incident'],
                  ['erase', 'Erase'],
                ] as const
              ).map(([id, label]) => (
                <Button
                  key={id}
                  variant={tool === id ? 'primary' : 'secondary'}
                  aria-label={`Brush: ${label}`}
                  aria-pressed={tool === id}
                  onClick={() => setTool(id)}
                >
                  {label}
                </Button>
              ))}
            </div>
            <CityMap
              grid={scenario.grid}
              tall
              costs={scenario.costs}
              incidents={scenario.incidents.filter((item) => item.tick === 0)}
              vehicles={scenario.vehicles}
              victims={scenario.victims}
              selected={cell}
              onSelect={(point) =>
                tool === 'terrain' || tool === 'erase' ? apply(point) : setCell(point)
              }
            />
            <Legend />
          </Panel>
          <Panel title="Editing tools">
            <div className="form-stack">
              <label className="field">
                Scenario name
                <input
                  maxLength={70}
                  value={scenario.name}
                  onChange={(e) => update({ ...scenario, name: e.target.value })}
                />
              </label>
              <label className="field">
                Description
                <input
                  maxLength={400}
                  value={scenario.description}
                  onChange={(e) => update({ ...scenario, description: e.target.value })}
                />
              </label>
              <label className="field">
                Brush
                <select value={tool} onChange={(e) => setTool(e.target.value as typeof tool)}>
                  <option value="terrain">Paint terrain</option>
                  <option value="victim">Place victim</option>
                  <option value="ambulance">Place ambulance</option>
                  <option value="firetruck">Place fire truck</option>
                  <option value="rescue">Place rescue unit</option>
                  <option value="incident">Schedule incident</option>
                  <option value="erase">Erase entities</option>
                </select>
              </label>
              {tool === 'terrain' && (
                <>
                  <label className="field">
                    Terrain
                    <select
                      aria-label="Terrain"
                      value={terrain}
                      onChange={(e) => setTerrain(e.target.value as Terrain)}
                    >
                      {terrains.map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                  {!isBlocked(terrain) && (
                    <label className="field">
                      Movement cost
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={
                          scenario.costs[terrain] ??
                          { congested: 3, damaged: 5, danger: 8, park: 2 }[terrain as string] ??
                          1
                        }
                        onChange={(e) =>
                          update({
                            ...scenario,
                            costs: { ...scenario.costs, [terrain]: +e.target.value },
                          })
                        }
                      />
                    </label>
                  )}
                </>
              )}
              {tool === 'incident' && (
                <>
                  <label className="field">
                    Incident
                    <select
                      value={incident}
                      onChange={(e) => setIncident(e.target.value as Incident['kind'])}
                    >
                      {['fire', 'flood', 'earthquake', 'blockage', 'collapse'].map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Scheduled tick
                    <input
                      type="number"
                      min={0}
                      max={2000}
                      value={tick}
                      onChange={(e) => setTick(+e.target.value)}
                    />
                  </label>
                </>
              )}
              <Coordinates label="Selected cell" value={cell} onChange={setCell} />
              <Button onClick={() => apply(cell)}>Apply brush</Button>
              {victim && (
                <>
                  <hr />
                  <label className="field">
                    Victim severity
                    <select
                      value={victim.severity}
                      onChange={(e) =>
                        updateVictim({ ...victim, severity: e.target.value as Victim['severity'] })
                      }
                    >
                      {['moderate', 'severe', 'critical'].map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Required equipment
                    <select
                      value={victim.requires}
                      onChange={(e) =>
                        updateVictim({ ...victim, requires: e.target.value as Equipment })
                      }
                    >
                      {equipment.map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={victim.hospital}
                      onChange={(e) => updateVictim({ ...victim, hospital: e.target.checked })}
                    />
                    Hospital transport
                  </label>
                </>
              )}
              {vehicle && (
                <fieldset className="check-list">
                  <legend>Vehicle equipment</legend>
                  {equipment.map((value) => (
                    <label key={value}>
                      <input
                        type="checkbox"
                        checked={vehicle.equipment.includes(value)}
                        onChange={() =>
                          updateVehicle({
                            ...vehicle,
                            equipment: vehicle.equipment.includes(value)
                              ? vehicle.equipment.filter((v) => v !== value)
                              : [...vehicle.equipment, value],
                          })
                        }
                      />
                      {value}
                    </label>
                  ))}
                </fieldset>
              )}
            </div>
          </Panel>
        </div>
      )}
      {!scenario && <Empty>Loading the scenario library…</Empty>}
    </>
  );
}
