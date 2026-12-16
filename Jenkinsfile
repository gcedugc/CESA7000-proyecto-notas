pipeline {
    agent { label 'notas-docker' }

    options {
        skipDefaultCheckout()
        disableConcurrentBuilds()
        timeout(time: 15, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '20'))
    }

    stages {
        stage('Clonar repositorio') {
            steps {
                deleteDir()
                script {
                    def revision = checkout scm
                    env.SOURCE_BRANCH = revision.GIT_BRANCH
                    env.IMAGE_TAG = sh(script: 'git rev-parse --short=12 HEAD', returnStdout: true).trim()
                }
                sh 'git log -1 --oneline'
            }
        }

        stage('Instalar dependencias') {
            steps {
                sh 'npm ci --no-audit --no-fund'
            }
        }

        stage('Pruebas y cobertura') {
            steps {
                sh 'npm run test:coverage'
            }
            post {
                always {
                    archiveArtifacts artifacts: 'coverage/lcov.info,coverage/lcov-report/**', allowEmptyArchive: true
                }
            }
        }

        stage('Calidad con SonarQube') {
            environment {
                SONAR_HOST_URL = 'http://sonarqube:9000'
            }
            steps {
                sh 'test -s coverage/lcov.info'
                withCredentials([string(credentialsId: 'sonarqube-notas', variable: 'SONAR_TOKEN')]) {
                    sh 'npm exec --yes -- @sonar/scan@5.1.0 -Dsonar.qualitygate.wait=true -Dsonar.qualitygate.timeout=300'
                }
            }
        }

        stage('Construir imagen Docker') {
            steps {
                sh 'docker build --progress=plain -t "api-notas:$IMAGE_TAG" .'
                sh 'docker image inspect --format="{{.Id}}" "api-notas:$IMAGE_TAG"'
            }
        }
        stage('Seguridad con Trivy') {
            steps {
                sh 'sh jenkins/trivy.sh'
            }
            post {
                always {
                    archiveArtifacts artifacts: 'reports/*', allowEmptyArchive: true
                }
            }
        }
        stage('Publicar en Docker Hub') {
            when {
                expression { env.SOURCE_BRANCH in ['origin/main', 'main'] }
            }
            environment {
                DOCKERHUB_IMAGE = 'eduuugc/cesa7000-notas'
            }
            steps {
                withCredentials([usernamePassword(credentialsId: 'dockerhub-notas',
                    usernameVariable: 'DOCKERHUB_USER', passwordVariable: 'DOCKERHUB_TOKEN')]) {
                    sh 'sh jenkins/publicar-dockerhub.sh'
                }
            }
            post {
                always {
                    archiveArtifacts artifacts: 'reports/dockerhub-*', allowEmptyArchive: true
                }
            }
        }
    }
}
