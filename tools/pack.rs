// Compact vertex streams for the three clients. A unit is a millimetre.
use std::io::{Read, Write, BufWriter};
fn main()->std::io::Result<()> {
 let mut raw=Vec::new();
 std::fs::File::open("work/lit")?.read_to_end(&mut raw)?;
 let mut out=BufWriter::new(std::fs::File::create("work/station.bin")?);
 let count=u32::from_le_bytes(raw[..4].try_into().unwrap()) as usize;
 out.write_all(&raw[..8])?;
 for vert in raw[8..8+52*count].chunks_exact(52){
  let f=|i:usize| f32::from_le_bytes(vert[i*4..i*4+4].try_into().unwrap());
  for i in 0..3{assert!(f(i).abs()<64.767);out.write_all(&((f(i)*1000.).round() as i16).to_le_bytes())?;}
  for i in 3..6{out.write_all(&[(f(i)*127.).round() as i8 as u8])?;}
  for i in 10..13{out.write_all(&[(f(i)*80.).round() as u8])?;}
  for i in 6..8{assert!(f(i).abs()<64.);out.write_all(&((f(i)*512.).round() as i16).to_le_bytes())?;}
  for i in 8..10{out.write_all(&((f(i)*65535.).round() as u16).to_le_bytes())?;}
 }
 out.write_all(&raw[8+52*count..])?;
 out.flush()
}
