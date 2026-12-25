package service

import (
	"backend/internal/models"
	"context"
	"fmt"
	"net/mail"
	"slices"
	"strings"
	"time"
	"unicode/utf8"
)

type ImportIssue struct {
	Index   int    `json:"index"`
	Message string `json:"message"`
}

func validatePatient(p *models.Patient) string {
	p.FullName = strings.TrimSpace(p.FullName)
	p.PhoneNumber = strings.TrimSpace(p.PhoneNumber)
	for _, f := range []**string{&p.Email, &p.MedicalRecordNumber, &p.BloodType, &p.EmergencyContactName, &p.EmergencyContactPhone, &p.Hostel, &p.Allergies, &p.Address} {
		if *f != nil {
			v := strings.TrimSpace(**f)
			if v == "" {
				*f = nil
			} else {
				*f = &v
			}
		}
	}
	length := utf8.RuneCountInString
	if n := length(p.FullName); n < 2 || n > 255 {
		return "Nama harus 2–255 karakter"
	}
	dob, err := time.Parse(time.DateOnly, p.DateOfBirth)
	if err != nil || dob.Year() < 1 || p.DateOfBirth > time.Now().UTC().Add(7*time.Hour).Format(time.DateOnly) {
		return "Tanggal lahir tidak valid"
	}
	if !slices.Contains([]string{"male", "female", "other"}, p.Gender) {
		return "Jenis kelamin tidak valid"
	}
	if !slices.Contains([]string{"teacher", "student", "general"}, p.PatientType) {
		return "Tipe pasien tidak valid"
	}
	if p.PhoneNumber == "" || length(p.PhoneNumber) > 20 {
		return "Telepon wajib diisi, maksimal 20 karakter"
	}
	if p.Email != nil {
		a, err := mail.ParseAddress(*p.Email)
		if err != nil || a.Address != *p.Email || length(*p.Email) > 255 {
			return "Email tidak valid"
		}
	}
	if p.BloodType != nil && !slices.Contains([]string{"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}, *p.BloodType) {
		return "Golongan darah tidak valid"
	}
	if p.MedicalRecordNumber != nil && length(*p.MedicalRecordNumber) > 100 {
		return "Nomor rekam medis maksimal 100 karakter"
	}
	if p.EmergencyContactName != nil && length(*p.EmergencyContactName) > 255 {
		return "Nama kontak darurat maksimal 255 karakter"
	}
	if p.EmergencyContactPhone != nil && length(*p.EmergencyContactPhone) > 20 {
		return "Telepon darurat maksimal 20 karakter"
	}
	return ""
}

func (s *patientService) ImportPatients(ctx context.Context, patients []models.Patient, commit bool) ([]ImportIssue, error) {
	if len(patients) == 0 || len(patients) > 1000 {
		return nil, fmt.Errorf("invalid batch size")
	}
	issues := []ImportIssue{}
	seen := make(map[string]bool)
	for i := range patients {
		p := &patients[i]
		if msg := validatePatient(p); msg != "" {
			issues = append(issues, ImportIssue{i, msg})
		}
		if p.MedicalRecordNumber != nil {
			key := strings.ToUpper(*p.MedicalRecordNumber)
			if seen[key] {
				issues = append(issues, ImportIssue{i, "Nomor rekam medis berulang dalam file"})
			}
			seen[key] = true
		}
	}
	if len(issues) > 0 {
		return issues, nil
	}
	existing, err := s.repo.Import(ctx, patients, commit)
	if err != nil {
		return nil, err
	}
	for i, p := range patients {
		if p.MedicalRecordNumber != nil && existing[strings.ToUpper(*p.MedicalRecordNumber)] {
			issues = append(issues, ImportIssue{i, "Nomor rekam medis sudah terdaftar"})
		}
	}
	if commit && len(issues) == 0 {
		s.cache.DeletePattern(ctx, "patients:list:*")
	}
	return issues, nil
}
