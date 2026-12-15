import Cocoa
import WebKit
let app = NSApplication.shared
let config = WKWebViewConfiguration()
config.websiteDataStore = .nonPersistent()
let web = WKWebView(frame:NSRect(x:0,y:0,width:1200,height:810),configuration:config)
let window = NSWindow(contentRect:web.bounds,styleMask:.borderless,backing:.buffered,defer:false)
window.contentView = web
window.orderFrontRegardless()
let file = URL(fileURLWithPath:FileManager.default.currentDirectoryPath).deletingLastPathComponent().appendingPathComponent("index.html")
class Delegate:NSObject, WKNavigationDelegate {
 func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!){
web.callAsyncJavaScript("""
if(!document.querySelector('#live').disabled)throw Error('missing consent')
document.querySelector('#begin').click()
await new Promise(r=>setTimeout(r,150))
document.querySelector('#stop').click()
if(document.querySelector('#status').textContent!=='Stopped')throw Error('stop')
document.querySelector('#begin').click()
await new Promise(r=>setTimeout(r,6700))
const label=document.querySelector('output').textContent
if(!label.includes('Mean deviation'))throw Error(document.querySelector('#status').textContent)
return label
""",arguments:[:],in:nil,in:.page){ result in
switch result{
case .failure(let error): print(error);exit(1)
case .success(let answer): print(answer ?? "")
}
web.takeSnapshot(with:nil){image,_ in
guard let data=image?.tiffRepresentation else{exit(1)}
try! NSBitmapImageRep(data:data)!.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:"practice.png"))
exit(0)
}

 }
 }
}
let delegate=Delegate()
web.navigationDelegate=delegate
web.loadFileURL(file,allowingReadAccessTo:file)
DispatchQueue.main.asyncAfter(deadline:.now()+25){exit(1)}
app.run()
