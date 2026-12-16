#[derive(Clone, Copy, Debug)]
pub struct Rect {
    pub top: f64,
    pub height: f64,
}
pub fn clamp(p: f64) -> f64 {
    p.clamp(0.0, 1.0)
}
pub fn chapter_state(rects: &[Rect], height: f64) -> Option<(usize, f64)> {
    let line = height * 0.46;
    let (i, r) = rects.iter().enumerate().min_by(|(_, a), (_, b)| {
        (a.top + a.height / 2.0 - line)
            .abs()
            .total_cmp(&(b.top + b.height / 2.0 - line).abs())
    })?;
    Some((i, clamp((line - r.top) / r.height.max(1.0))))
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn scene_selection_reverses_and_clamps() {
        for (scroll, want) in [(-300., 0), (200., 0), (1000., 1), (1900., 2), (2800., 3)] {
            let r = (0..4)
                .map(|i| Rect {
                    top: i as f64 * 900. - scroll,
                    height: 900.,
                })
                .collect::<Vec<_>>();
            assert_eq!(chapter_state(&r, 900.).unwrap().0, want);
        }
        assert_eq!(clamp(-5.), 0.);
        assert_eq!(clamp(2.), 1.);
    }
}
