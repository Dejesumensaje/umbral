import AVFoundation
import AppKit
let a = CommandLine.arguments
let url = URL(fileURLWithPath: a[1]); let outDir = a[2]
let asset = AVURLAsset(url: url)
let tr = asset.tracks(withMediaType: .video)[0]
let fps = Double(tr.nominalFrameRate); let dur = asset.duration.seconds
let n = Int((dur*fps).rounded())
FileHandle.standardError.write("fps \(fps) dur \(dur) size \(tr.naturalSize) n \(n)\n".data(using:.utf8)!)
let g = AVAssetImageGenerator(asset: asset)
g.requestedTimeToleranceBefore = .zero; g.requestedTimeToleranceAfter = .zero
g.appliesPreferredTrackTransform = true
for i in 0..<n {
  let t = CMTime(value: CMTimeValue(i), timescale: CMTimeScale(fps))
  do {
    let cg = try g.copyCGImage(at: t, actualTime: nil)
    let rep = NSBitmapImageRep(cgImage: cg)
    let d = rep.representation(using: .png, properties: [:])!
    try d.write(to: URL(fileURLWithPath: String(format: "%@/f%03d.png", outDir, i)))
  } catch { print("err \(i) \(error)") }
}
