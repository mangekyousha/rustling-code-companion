//! Jeu de la vie de Conway sur une grille torique (les bords se rejoignent).
//!
//! Chaque case stocke l'âge de la cellule : 0 = morte, 1..=255 = vivante
//! depuis autant de générations (plafonné à 255).

use wasm_bindgen::prelude::*;

const GLIDER: &str = ".O.\n..O\nOOO";
const LWSS: &str = ".O..O\nO....\nO...O\nOOOO.";
const R_PENTOMINO: &str = ".OO\nOO.\n.O.";
const PULSAR: &str = "..OOO...OOO..\n.............\nO....O.O....O\nO....O.O....O\nO....O.O....O\n..OOO...OOO..\n.............\n..OOO...OOO..\nO....O.O....O\nO....O.O....O\nO....O.O....O\n.............\n..OOO...OOO..";
const GOSPER_GUN: &str = "........................O...........\n......................O.O...........\n............OO......OO............OO\n...........O...O....OO............OO\nOO........O.....O...OO..............\nOO........O...O.OO....O.O...........\n..........O.....O.......O...........\n...........O...O....................\n............OO......................";

fn pattern(name: &str) -> Option<&'static str> {
    match name {
        "glider" => Some(GLIDER),
        "lwss" => Some(LWSS),
        "r_pentomino" => Some(R_PENTOMINO),
        "pulsar" => Some(PULSAR),
        "gosper_gun" => Some(GOSPER_GUN),
        _ => None,
    }
}

#[wasm_bindgen]
pub struct Universe {
    width: u32,
    height: u32,
    cells: Vec<u8>,
    next: Vec<u8>,
    generation: u32,
}

#[wasm_bindgen]
impl Universe {
    #[wasm_bindgen(constructor)]
    pub fn new(width: u32, height: u32) -> Universe {
        let width = width.max(1);
        let height = height.max(1);
        let size = (width * height) as usize;
        Universe {
            width,
            height,
            cells: vec![0; size],
            next: vec![0; size],
            generation: 0,
        }
    }

    pub fn width(&self) -> u32 {
        self.width
    }

    pub fn height(&self) -> u32 {
        self.height
    }

    pub fn generation(&self) -> u32 {
        self.generation
    }

    /// Nombre de cellules vivantes.
    pub fn alive(&self) -> u32 {
        self.cells.iter().filter(|&&c| c > 0).count() as u32
    }

    /// Copie de la grille (âge de chaque cellule, ligne par ligne).
    pub fn cells(&self) -> Vec<u8> {
        self.cells.clone()
    }

    pub fn is_alive(&self, row: u32, col: u32) -> bool {
        self.cells[self.index(row as i64, col as i64)] > 0
    }

    pub fn set_cell(&mut self, row: u32, col: u32, alive: bool) {
        let i = self.index(row as i64, col as i64);
        if alive {
            if self.cells[i] == 0 {
                self.cells[i] = 1;
            }
        } else {
            self.cells[i] = 0;
        }
    }

    pub fn clear(&mut self) {
        self.cells.iter_mut().for_each(|c| *c = 0);
        self.generation = 0;
    }

    /// Remplit la grille au hasard. `density` est la part de cellules vivantes (0 à 1).
    pub fn randomize(&mut self, seed: u32, density: f32) {
        let mut state = if seed == 0 { 0x9E37_79B9 } else { seed };
        let threshold = (density.clamp(0.0, 1.0) * 65536.0) as u32;
        for c in self.cells.iter_mut() {
            // xorshift32
            state ^= state << 13;
            state ^= state >> 17;
            state ^= state << 5;
            *c = if (state >> 8) & 0xFFFF < threshold { 1 } else { 0 };
        }
        self.generation = 0;
    }

    /// Pose un motif connu, centré sur (row, col). Renvoie false si le nom est inconnu.
    pub fn place(&mut self, name: &str, row: u32, col: u32) -> bool {
        let Some(art) = pattern(name) else {
            return false;
        };
        let lines: Vec<&str> = art.lines().collect();
        let h = lines.len() as i64;
        let w = lines.iter().map(|l| l.len()).max().unwrap_or(0) as i64;
        let top = row as i64 - h / 2;
        let left = col as i64 - w / 2;
        for (r, line) in lines.iter().enumerate() {
            for (c, ch) in line.bytes().enumerate() {
                if ch == b'O' {
                    let i = self.index(top + r as i64, left + c as i64);
                    if self.cells[i] == 0 {
                        self.cells[i] = 1;
                    }
                }
            }
        }
        true
    }

    /// Avance d'une génération.
    pub fn tick(&mut self) {
        let w = self.width as i64;
        let h = self.height as i64;
        for row in 0..h {
            for col in 0..w {
                let mut n = 0u8;
                for dr in [-1i64, 0, 1] {
                    for dc in [-1i64, 0, 1] {
                        if (dr != 0 || dc != 0) && self.cells[self.index(row + dr, col + dc)] > 0 {
                            n += 1;
                        }
                    }
                }
                let i = (row * w + col) as usize;
                let age = self.cells[i];
                self.next[i] = match (age > 0, n) {
                    (true, 2) | (true, 3) => age.saturating_add(1),
                    (false, 3) => 1,
                    _ => 0,
                };
            }
        }
        std::mem::swap(&mut self.cells, &mut self.next);
        self.generation = self.generation.wrapping_add(1);
    }
}

impl Universe {
    fn index(&self, row: i64, col: i64) -> usize {
        let r = row.rem_euclid(self.height as i64);
        let c = col.rem_euclid(self.width as i64);
        (r * self.width as i64 + c) as usize
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn alive_cells(u: &Universe) -> Vec<(u32, u32)> {
        let mut v = Vec::new();
        for r in 0..u.height() {
            for c in 0..u.width() {
                if u.is_alive(r, c) {
                    v.push((r, c));
                }
            }
        }
        v
    }

    #[test]
    fn lone_cell_dies() {
        let mut u = Universe::new(8, 8);
        u.set_cell(3, 3, true);
        u.tick();
        assert_eq!(u.alive(), 0);
    }

    #[test]
    fn block_is_stable() {
        let mut u = Universe::new(8, 8);
        for (r, c) in [(2, 2), (2, 3), (3, 2), (3, 3)] {
            u.set_cell(r, c, true);
        }
        u.tick();
        assert_eq!(alive_cells(&u), vec![(2, 2), (2, 3), (3, 2), (3, 3)]);
    }

    #[test]
    fn blinker_oscillates() {
        let mut u = Universe::new(8, 8);
        for c in [2, 3, 4] {
            u.set_cell(3, c, true);
        }
        u.tick();
        assert_eq!(alive_cells(&u), vec![(2, 3), (3, 3), (4, 3)]);
        u.tick();
        assert_eq!(alive_cells(&u), vec![(3, 2), (3, 3), (3, 4)]);
        assert_eq!(u.generation(), 2);
    }

    #[test]
    fn overcrowded_cell_dies() {
        let mut u = Universe::new(8, 8);
        for (r, c) in [(3, 3), (2, 3), (4, 3), (3, 2), (3, 4)] {
            u.set_cell(r, c, true);
        }
        u.tick();
        assert!(!u.is_alive(3, 3));
    }

    #[test]
    fn glider_moves_diagonally_and_wraps() {
        let mut u = Universe::new(6, 6);
        assert!(u.place("glider", 2, 2));
        let before = alive_cells(&u);
        // Un planeur avance d'une case en diagonale toutes les 4 générations :
        // sur une grille torique 6x6 il revient à sa place après 24 générations.
        for _ in 0..24 {
            u.tick();
        }
        assert_eq!(alive_cells(&u), before);
    }

    #[test]
    fn unknown_pattern_is_refused() {
        let mut u = Universe::new(6, 6);
        assert!(!u.place("nope", 2, 2));
        assert_eq!(u.alive(), 0);
    }
}
