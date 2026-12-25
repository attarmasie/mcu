package database

import (
	"backend/internal/cache"
	"backend/internal/models"
	"backend/internal/repository"
	"backend/internal/service"
	"fmt"
	"testing"
)

func TestImportPatients(t *testing.T) {
	tx := testSchema(t)
	if err := Migrate(tx); err != nil {
		t.Fatal(err)
	}
	svc := service.NewPatientService(repository.NewPatientRepository(tx), cache.NewNoOpCache())
	patient := func(n string) models.Patient {
		return models.Patient{FullName: "Pasien Contoh", Gender: "male", PatientType: "student", DateOfBirth: "2005-03-02", PhoneNumber: "08123", MedicalRecordNumber: &n}
	}
	check := func(rows []models.Patient, commit bool, issues int, want int64) {
		t.Helper()
		got, err := svc.ImportPatients(t.Context(), rows, commit)
		if err != nil || len(got) != issues {
			t.Fatalf("issues %v, err %v", got, err)
		}
		var count int64
		if err := tx.Model(&models.Patient{}).Count(&count).Error; err != nil || count != want {
			t.Fatalf("got %d records, want %d (%v)", count, want, err)
		}
	}
	check([]models.Patient{patient("Aa"), patient(" aa ")}, true, 1, 0)
	check([]models.Patient{patient("A")}, false, 0, 0)
	check([]models.Patient{patient("A"), patient("B")}, true, 0, 2)
	check([]models.Patient{patient(" a "), patient("C")}, true, 1, 2)
	bad := patient("D")
	bad.Gender = "invalid"
	check([]models.Patient{patient("C"), bad}, true, 1, 2)
	// Force a database error in the second batch. No rows from the first should survive.
	if err := tx.Exec("ALTER TABLE patients ADD CONSTRAINT fixture_limit CHECK (medical_record_number <> '100')").Error; err != nil {
		t.Fatal(err)
	}
	batch := make([]models.Patient, 101)
	for i := range batch {
		batch[i] = patient(fmt.Sprint(i))
	}
	if _, err := svc.ImportPatients(t.Context(), batch, true); err == nil {
		t.Fatal("expected constraint error")
	}
	check([]models.Patient{patient("C")}, false, 0, 2)
}
