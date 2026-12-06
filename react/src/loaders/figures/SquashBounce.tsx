// <Loader variant="squash-bounce">: one slanted pixel bouncing on a tilted
// floor with squash and stretch, its soft shadow widening as it lands. With
// motion off it rests on the floor.
export function SquashBounceFigure() {
  return <div className="sl-ld-bounce">
    <span className="sl-ld-bounce-floor" />
    <span className="sl-ld-bounce-shadow" />
    <span className="sl-ld-bounce-body"><i className="sl-ld-bounce-pixel" /></span>
  </div>
}
