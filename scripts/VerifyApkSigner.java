import com.android.apksig.ApkVerifier;
import java.io.File;
import java.security.MessageDigest;
import java.security.cert.X509Certificate;
import java.util.HexFormat;
import java.util.List;

/** Fail closed unless Android's APK signature verifier returns the pinned signer. */
class VerifyApkSigner {
    public static void main(String[] args) throws Exception {
        if (args.length != 2 || !args[1].matches("[0-9a-f]{64}")) {
            throw new IllegalArgumentException("Expected APK path and SHA-256 certificate pin");
        }
        ApkVerifier.Result result = new ApkVerifier.Builder(new File(args[0])).build().verify();
        if (!result.isVerified()) {
            throw new SecurityException("APK signature did not verify: " + result.getErrors());
        }
        List<X509Certificate> signers = result.getSignerCertificates();
        if (signers.size() != 1) {
            throw new SecurityException("Expected one APK signer, found " + signers.size());
        }
        String actual = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(signers.get(0).getEncoded()));
        if (!actual.equals(args[1])) {
            throw new SecurityException("APK certificate mismatch; expected " + args[1] + ", actual " + actual);
        }
        System.out.println("APK signature verified. Certificate SHA-256: " + actual);
    }
}
