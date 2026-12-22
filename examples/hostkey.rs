

use sha1::{Digest, Sha1};
use ssh2::{MethodType, Session};
use std::net::TcpStream;

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let host = args.get(1).cloned().unwrap_or("127.0.0.1".into());
    let port: u16 = args.get(2).and_then(|p| p.parse().ok()).unwrap_or(22);
    let tcp = TcpStream::connect((host.as_str(), port)).expect("tcp");
    let mut sess = Session::new().expect("session");
    match args.get(3).map(|s| s.as_str()) {
        Some("c") | Some("pref") => {
            
            sess.method_pref(
                MethodType::HostKey,
                "ecdsa-sha2-nistp256,ssh-ed25519,rsa-sha2-512,rsa-sha2-256",
            )
            .expect("pref");
        }
        Some(pref) => sess.method_pref(MethodType::HostKey, pref).expect("pref"),
        None => {}
    }
    sess.set_tcp_stream(tcp);
    sess.handshake().expect("handshake");
    match sess.host_key() {
        Some((blob, kind)) => {
            let dg = Sha1::digest(blob);
            let mut fp = String::from("SHA1:");
            for (i, b) in dg.iter().enumerate() {
                if i > 0 {
                    fp.push(':');
                }
                fp.push_str(&format!("{:02x}", b));
            }
            println!("{host}:{port} kind={kind:?} len={} {fp}", blob.len());
        }
        None => println!("{host}:{port} no host key"),
    }
}