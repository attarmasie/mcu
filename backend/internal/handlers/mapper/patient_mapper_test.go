package mapper

import (
	"backend/internal/generated"
	"backend/internal/models"
	"testing"
)

func TestPatientHostelRoundTrip(t *testing.T) {
	hostel := "Asrama A"
	for _, value := range []*string{nil, &hostel} {
		patient := ToModelPatient(generated.CreatePatientRequest{Hostel: value})
		got := ToGeneratedPatient(patient).Hostel
		if (got == nil) != (value == nil) || (got != nil && *got != *value) {
			t.Fatal("patient hostel changed during mapping")
		}
	}
}

func TestCheckupIncludesLoadedPatientName(t *testing.T) {
	checkup := &models.PatientCheckup{Patient: models.Patient{FullName: "Pasien Contoh"}}
	got := ToGeneratedPatientCheckup(checkup)
	if got.PatientName == nil || *got.PatientName != checkup.Patient.FullName {
		t.Fatal("missing patient name")
	}
}
