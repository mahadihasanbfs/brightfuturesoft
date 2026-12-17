package com.brightfuturesoft.dashboard;

import android.os.CancellationSignal;
import androidx.core.content.ContextCompat;
import androidx.credentials.CreateCredentialResponse;
import androidx.credentials.CreatePublicKeyCredentialRequest;
import androidx.credentials.CreatePublicKeyCredentialResponse;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.GetPublicKeyCredentialOption;
import androidx.credentials.PublicKeyCredential;
import androidx.credentials.exceptions.CreateCredentialCancellationException;
import androidx.credentials.exceptions.CreateCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;
import androidx.credentials.exceptions.publickeycredential.CreatePublicKeyCredentialDomException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Passkeys (fingerprint, face or screen lock) through Android's Credential Manager. */
@CapacitorPlugin(name = "Passkey")
public class PasskeyPlugin extends Plugin {

    @PluginMethod
    public void create(PluginCall call) {
        try {
            CredentialManager.create(getContext()).createCredentialAsync(getActivity(),
                    new CreatePublicKeyCredentialRequest(call.getString("request", "")),
                    new CancellationSignal(), ContextCompat.getMainExecutor(getContext()),
                    new CredentialManagerCallback<CreateCredentialResponse, CreateCredentialException>() {
                        @Override
                        public void onResult(CreateCredentialResponse result) {
                            call.resolve(new JSObject().put("response", ((CreatePublicKeyCredentialResponse) result).getRegistrationResponseJson()));
                        }

                        @Override
                        public void onError(CreateCredentialException e) {
                            boolean exists = e instanceof CreatePublicKeyCredentialDomException
                                    && ((CreatePublicKeyCredentialDomException) e).getDomError().getType().endsWith("INVALID_STATE_ERROR");
                            call.reject(String.valueOf(e.getMessage()),
                                    e instanceof CreateCredentialCancellationException ? "NotAllowedError" : exists ? "InvalidStateError" : "Error");
                        }
                    });
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void get(PluginCall call) {
        try {
            GetCredentialRequest request = new GetCredentialRequest.Builder()
                    .addCredentialOption(new GetPublicKeyCredentialOption(call.getString("request", "")))
                    .build();
            CredentialManager.create(getContext()).getCredentialAsync(getActivity(), request,
                    new CancellationSignal(), ContextCompat.getMainExecutor(getContext()),
                    new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                        @Override
                        public void onResult(GetCredentialResponse result) {
                            Credential credential = result.getCredential();
                            if (credential instanceof PublicKeyCredential) {
                                call.resolve(new JSObject().put("response", ((PublicKeyCredential) credential).getAuthenticationResponseJson()));
                            } else {
                                call.reject("That was not a passkey");
                            }
                        }

                        @Override
                        public void onError(GetCredentialException e) {
                            if (e instanceof NoCredentialException) {
                                call.reject("No passkey on this phone yet. Sign in with your password, then add one from Passkeys in the profile menu.");
                            } else {
                                call.reject(String.valueOf(e.getMessage()), e instanceof GetCredentialCancellationException ? "NotAllowedError" : "Error");
                            }
                        }
                    });
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }
}
